import { ApiError } from './identity.errors.js';

export function readCookies(header = '') {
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

export function requestContext(request) {
  return { ipAddress: request.ip, userAgent: request.get('user-agent') };
}

export function createAuthenticationMiddleware(identityService, cookieName) {
  return async function authenticate(request, response, next) {
    try {
      const token = readCookies(request.get('cookie'))[cookieName];
      request.auth = await identityService.authenticate(token);
      request.sessionToken = token;
      next();
    } catch (error) {
      next(error instanceof Error ? error : new ApiError(401, 'UNAUTHENTICATED', 'Sign in is required.'));
    }
  };
}
