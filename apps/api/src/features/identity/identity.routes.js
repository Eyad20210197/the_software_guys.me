import { Router } from 'express';
import { z } from 'zod';
import { ApiError } from './identity.errors.js';
import { ROLES } from './identity.constants.js';

const credentialsSchema = z.object({
  email: z.email().max(320),
  password: z.string().min(1).max(200),
}).strict();

const acceptInvitationSchema = z.object({
  password: z.string().min(12).max(200),
}).strict();

const invitationSchema = z.object({
  email: z.email().max(320),
  displayName: z.string().trim().min(1).max(120),
  role: z.enum(ROLES),
}).strict();

const statusSchema = z.object({ isActive: z.boolean() }).strict();
const tokenParameterSchema = z.object({ token: z.string().min(32).max(200) });
const userParameterSchema = z.object({ userId: z.uuid() });

function readCookies(header = '') {
  return Object.fromEntries(header.split(';').flatMap(part => {
    const separator = part.indexOf('=');
    if (separator < 0) return [];
    try {
      return [[decodeURIComponent(part.slice(0, separator).trim()), decodeURIComponent(part.slice(separator + 1).trim())]];
    } catch {
      return [];
    }
  }));
}

function requestContext(request) {
  return {
    ipAddress: request.ip,
    userAgent: request.get('user-agent'),
  };
}

function setSessionCookie(response, cookieName, session, isProduction) {
  response.cookie(cookieName, session.token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/v1',
    expires: session.expiresAt,
  });
}

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new ApiError(422, 'VALIDATION_ERROR', 'The request contains invalid fields.');
    error.issues = result.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message }));
    throw error;
  }
  return result.data;
}

export function createIdentityRouter(identityService, { cookieName, isProduction }) {
  const router = Router();

  async function authenticate(request, response, next) {
    try {
      const token = readCookies(request.get('cookie'))[cookieName];
      request.auth = await identityService.authenticate(token);
      request.sessionToken = token;
      next();
    } catch (error) {
      next(error);
    }
  }

  router.post('/auth/sign-in', async (request, response) => {
    const input = parse(credentialsSchema, request.body);
    const result = await identityService.signIn(input, requestContext(request));
    setSessionCookie(response, cookieName, result, isProduction);
    response.json({ data: { user: result.user } });
  });

  router.post('/auth/invitations/:token/accept', async (request, response) => {
    const { token } = parse(tokenParameterSchema, request.params);
    const { password } = parse(acceptInvitationSchema, request.body);
    const result = await identityService.acceptInvitation(token, password, requestContext(request));
    setSessionCookie(response, cookieName, result, isProduction);
    response.status(201).json({ data: { user: result.user } });
  });

  router.get('/auth/session', authenticate, (request, response) => {
    response.set('Cache-Control', 'no-store');
    response.json({ data: { user: request.auth.user } });
  });

  router.post('/auth/sign-out', async (request, response) => {
    const token = readCookies(request.get('cookie'))[cookieName];
    await identityService.signOut(token, null, requestContext(request));
    response.clearCookie(cookieName, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/api/v1',
    });
    response.status(204).end();
  });

  router.post('/staff/invitations', authenticate, async (request, response) => {
    const result = await identityService.createInvitation(
      request.auth.user,
      parse(invitationSchema, request.body),
      requestContext(request),
    );
    response.status(201).json({ data: result });
  });

  router.get('/staff/users', authenticate, async (request, response) => {
    response.json({ data: { users: await identityService.listUsers(request.auth.user) } });
  });

  router.get('/staff/audit-events', authenticate, async (request, response) => {
    response.json({ data: { events: await identityService.listAuditEvents(request.auth.user) } });
  });

  router.patch('/staff/users/:userId/status', authenticate, async (request, response) => {
    const { userId } = parse(userParameterSchema, request.params);
    const { isActive } = parse(statusSchema, request.body);
    const user = await identityService.setUserActive(
      request.auth.user,
      userId,
      isActive,
      requestContext(request),
    );
    response.json({ data: { user } });
  });

  return router;
}
