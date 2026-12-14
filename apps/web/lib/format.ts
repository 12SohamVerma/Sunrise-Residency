export function timeAgo(input: string | Date, now: Date = new Date()): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** OCCUPIED → Occupied, UNDER_MAINTENANCE → Under maintenance */
export function humanize(value: string): string {
  const s = value.replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export type StaffCategory = 'Security' | 'Housekeeping' | 'Maintenance' | 'Other';

/** Staff roles are free text; bucket them for filtering and colour coding. */
export function staffCategory(role: string): StaffCategory {
  const r = role.toLowerCase();
  if (/(secur|guard|watch|gate|bouncer)/.test(r)) return 'Security';
  if (/(house|clean|sweep|janitor|garden|maid|keeping)/.test(r)) return 'Housekeeping';
  if (/(mainten|electric|plumb|technic|lift|repair|engineer|mechanic|carpent)/.test(r)) return 'Maintenance';
  return 'Other';
}
