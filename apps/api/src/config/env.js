import { z } from 'zod';
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.url(),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(20).default(5),
  SESSION_COOKIE_NAME: z.string().regex(/^[A-Za-z0-9_-]+$/).default('tsg_session'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(24 * 30).default(168),
  INVITATION_TTL_HOURS: z.coerce.number().int().min(1).max(24 * 14).default(48),
  PUBLIC_API_URL: z.url().default('http://localhost:4000'),
  UPLOADS_DIRECTORY: z.string().min(1).default('apps/api/uploads'),
  STORAGE_PROVIDER: z.enum(['local', 'cloudinary']).default('local'),
  CLOUDINARY_URL: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().min(1).max(200).default('softwareguys/projects'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  INQUIRY_HASH_SECRET: z.string().min(32),
  INQUIRY_DRAFT_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(14),
}).superRefine((value, context) => {
  if (value.STORAGE_PROVIDER === 'cloudinary' && !value.CLOUDINARY_URL) {
    context.addIssue({ code: 'custom', path: ['CLOUDINARY_URL'], message: 'Required for Cloudinary storage.' });
  }
});
export function readEnv(source = process.env) {
  const result = schema.safeParse(source);
  if (!result.success) throw new Error('Invalid environment fields: ' + result.error.issues.map(issue => issue.path.join('.')).join(', '));
  return result.data;
}
