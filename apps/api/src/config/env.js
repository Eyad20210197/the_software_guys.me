import { z } from 'zod';

const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;
const optionalTrimmed = z.preprocess(
  v => (typeof v === 'string' ? (v.trim() || undefined) : v),
  z.string().optional(),
);

function isValidVapidSubject(value) {
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'https:' || parsed.protocol === 'mailto:') && parsed.hostname !== 'localhost';
  } catch {
    return false;
  }
}

function isValidBase64UrlByteLength(value, expectedBytes) {
  return BASE64URL_PATTERN.test(value) && Buffer.from(value, 'base64url').length === expectedBytes;
}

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
  STORAGE_PROVIDER: z.preprocess(v => typeof v === 'string' ? v.trim() : v, z.enum(['local', 'imagekit'])).default('local'),
  IMAGEKIT_PUBLIC_KEY: z.preprocess(v => typeof v === 'string' ? v.trim() : v, z.string().optional()),
  IMAGEKIT_PRIVATE_KEY: z.preprocess(v => typeof v === 'string' ? v.trim() : v, z.string().optional()),
  IMAGEKIT_SECRET_KEY: z.preprocess(v => typeof v === 'string' ? v.trim() : v, z.string().optional()),
  IMAGEKIT_URL_ENDPOINT: z.preprocess(v => typeof v === 'string' ? v.trim() : v, z.string().optional()),
  IMAGEKIT_FOLDER: z.preprocess(v => typeof v === 'string' ? v.trim() : v, z.string().min(1).max(200).default('softwareguys/projects')),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  INQUIRY_HASH_SECRET: z.string().min(32),
  INQUIRY_DRAFT_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(14),
  VAPID_PUBLIC_KEY: optionalTrimmed,
  VAPID_PRIVATE_KEY: optionalTrimmed,
  VAPID_SUBJECT: optionalTrimmed,
  FOLLOW_UP_REMINDER_INTERVAL_SECONDS: z.coerce.number().int().min(0).max(3600).default(60),
  FOLLOW_UP_REMINDER_LEAD_MINUTES: z.coerce.number().int().min(0).max(1440).default(15),
}).superRefine((value, context) => {
  if (value.STORAGE_PROVIDER === 'imagekit') {
    if (!value.IMAGEKIT_PUBLIC_KEY) {
      context.addIssue({ code: 'custom', path: ['IMAGEKIT_PUBLIC_KEY'], message: 'Required for ImageKit storage.' });
    }
    if (!value.IMAGEKIT_PRIVATE_KEY && !value.IMAGEKIT_SECRET_KEY) {
      context.addIssue({ code: 'custom', path: ['IMAGEKIT_PRIVATE_KEY'], message: 'Required for ImageKit storage.' });
    }
    if (!value.IMAGEKIT_URL_ENDPOINT) {
      context.addIssue({ code: 'custom', path: ['IMAGEKIT_URL_ENDPOINT'], message: 'Required for ImageKit storage.' });
    }
  }
  const hasAnyVapid = Boolean(value.VAPID_PUBLIC_KEY || value.VAPID_PRIVATE_KEY || value.VAPID_SUBJECT);
  if (hasAnyVapid) {
    if (!value.VAPID_PUBLIC_KEY || !isValidBase64UrlByteLength(value.VAPID_PUBLIC_KEY, 65)) {
      context.addIssue({ code: 'custom', path: ['VAPID_PUBLIC_KEY'], message: 'Must be a valid URL-safe Base64 VAPID public key (65 bytes).' });
    }
    if (!value.VAPID_PRIVATE_KEY || !isValidBase64UrlByteLength(value.VAPID_PRIVATE_KEY, 32)) {
      context.addIssue({ code: 'custom', path: ['VAPID_PRIVATE_KEY'], message: 'Must be a valid URL-safe Base64 VAPID private key (32 bytes).' });
    }
    if (!value.VAPID_SUBJECT || !isValidVapidSubject(value.VAPID_SUBJECT)) {
      context.addIssue({ code: 'custom', path: ['VAPID_SUBJECT'], message: 'Must be an https:// (non-localhost) or mailto: URI.' });
    }
  }
});
export function readEnv(source = process.env) {
  const sanitized = {};
  for (const [rawKey, rawValue] of Object.entries(source)) {
    const key = rawKey.trim();
    let val = rawValue;
    if (typeof val === 'string') {
      val = val.trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1).trim();
      }
    }
    sanitized[key] = val;

    // Fuzzy match ImageKit keys regardless of casing, spaces, or underscores
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalized === 'imagekitprivatekey' || normalized === 'imagekitsecretkey') {
      sanitized.IMAGEKIT_PRIVATE_KEY = val;
    }
    if (normalized === 'imagekitpublickey') {
      sanitized.IMAGEKIT_PUBLIC_KEY = val;
    }
    if (normalized === 'imagekiturlendpoint' || normalized === 'imagekitendpointurl' || normalized === 'imagekitendpoint') {
      sanitized.IMAGEKIT_URL_ENDPOINT = val;
    }
  }

  const result = schema.safeParse(sanitized);
  if (!result.success) {
    const errorDetails = result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    const detectedEnvKeys = Object.keys(source).filter(k => {
      const lower = k.toLowerCase();
      return lower.includes('image') || lower.includes('kit') || lower.includes('storage') || lower.includes('key');
    });
    console.error(`[Env Error] ${errorDetails}`);
    console.error(`[Env Debug] Related keys found in process.env:`, detectedEnvKeys);
    throw new Error('Invalid environment fields: ' + result.error.issues.map(issue => issue.path.join('.')).join(', '));
  }
  return result.data;
}
