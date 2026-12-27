export interface AuthUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
  organizationId: string | null;
}

const STAFF_ROLES = ['SUPER_ADMIN', 'ORG_ADMIN', 'STAFF'];
const ADMIN_ROLES = ['SUPER_ADMIN', 'ORG_ADMIN'];
const PROVIDER_ADMIN_ROLES = ['PROVIDER', 'ORG_ADMIN', 'SUPER_ADMIN'];

export function isStaff(roles: string[] | undefined): boolean {
  return !!roles && STAFF_ROLES.some((r) => roles.includes(r));
}

export function isAdmin(roles: string[] | undefined): boolean {
  return !!roles && ADMIN_ROLES.some((r) => roles.includes(r));
}

export function isProviderAdmin(roles: string[] | undefined): boolean {
  return !!roles && PROVIDER_ADMIN_ROLES.some((r) => roles.includes(r));
}

export function slugify(input: string): string {
  const s = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return s || 'item';
}
