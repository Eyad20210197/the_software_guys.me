export const ROLES = Object.freeze([
  'platform-admin',
  'marketing-manager',
  'sales-manager',
  'sales-employee',
]);

export const ADMIN_ROLE = 'platform-admin';

export function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    isActive: user.isActive,
  };
}
