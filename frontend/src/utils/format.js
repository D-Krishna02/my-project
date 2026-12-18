export const STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];
export const ACCESS_LEVELS = ['READ', 'WRITE', 'ADMIN'];
export const ROLES = ['REQUESTER', 'APPROVER'];

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function titleCase(value) {
  return value ? value.charAt(0) + value.slice(1).toLowerCase() : '';
}
