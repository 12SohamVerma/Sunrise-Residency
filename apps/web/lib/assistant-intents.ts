/**
 * Command understanding for the SocietyOS assistant. Deterministic pattern
 * matching over the transcript: predictable, instant, and it never invents data.
 */
export type Intent =
  | { kind: 'navigate'; href: string; label: string; permission?: string }
  | { kind: 'count'; metric: 'residents' | 'flats' | 'vacant' | 'occupied' | 'maintenance' | 'staff' | 'requests' | 'notices' }
  | { kind: 'overview' }
  | { kind: 'logout' }
  | { kind: 'destructive'; what: string }
  | { kind: 'help' }
  | { kind: 'unknown' };

const has = (text: string, ...words: string[]) => words.some((w) => text.includes(w));

export function parseIntent(raw: string): Intent {
  const text = raw.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return { kind: 'unknown' };

  if (has(text, 'help', 'what can you do', 'commands')) return { kind: 'help' };

  if (has(text, 'delete', 'archive', 'remove', 'deactivate')) {
    return { kind: 'destructive', what: text };
  }

  if (has(text, 'log out', 'logout', 'sign out')) return { kind: 'logout' };

  const isQuestion = has(text, 'how many', 'count', 'number of', 'total');
  if (isQuestion) {
    if (has(text, 'vacant', 'empty')) return { kind: 'count', metric: 'vacant' };
    if (has(text, 'occupied')) return { kind: 'count', metric: 'occupied' };
    if (has(text, 'request', 'complaint', 'issue')) return { kind: 'count', metric: 'requests' };
    if (has(text, 'notice', 'announcement')) return { kind: 'count', metric: 'notices' };
    if (has(text, 'maintenance')) return { kind: 'count', metric: 'maintenance' };
    if (has(text, 'resident', 'people', 'members')) return { kind: 'count', metric: 'residents' };
    if (has(text, 'staff', 'employee', 'guard')) return { kind: 'count', metric: 'staff' };
    if (has(text, 'flat', 'apartment', 'unit')) return { kind: 'count', metric: 'flats' };
  }

  if (has(text, 'overview', 'summary', 'status of', 'how is my society', "what's happening", 'whats happening')) {
    return { kind: 'overview' };
  }

  if (has(text, 'add resident', 'new resident', 'create resident', 'register resident')) {
    return { kind: 'navigate', href: '/residents/new', label: 'the new resident form', permission: 'residents.create' };
  }
  if (has(text, 'add flat', 'new flat', 'create flat')) {
    return { kind: 'navigate', href: '/flats/new', label: 'the new flat form', permission: 'property.manage' };
  }
  if (has(text, 'add staff', 'new staff', 'create staff', 'hire')) {
    return { kind: 'navigate', href: '/staff/new', label: 'the new staff form', permission: 'staff.create' };
  }

  const search = text.match(/(?:find|search(?: for)?|look up|show me) (?:resident |residents named |resident named )?(.+?)(?: in residents)?$/);
  if (search && has(text, 'resident') && !has(text, 'all residents', 'show residents', 'list residents')) {
    const q = search[1].replace(/\b(resident|residents|named|called)\b/g, '').trim();
    if (q.length > 1) {
      return { kind: 'navigate', href: `/residents?q=${encodeURIComponent(q)}`, label: `residents matching “${q}”`, permission: 'residents.read' };
    }
  }

  if (has(text, 'raise request', 'new request', 'raise a request', 'report an issue', 'complaint')) {
    return { kind: 'navigate', href: '/maintenance/new', label: 'a new maintenance request', permission: 'maintenance.create' };
  }
  if (has(text, 'send notice', 'new notice', 'post notice', 'publish notice')) {
    return { kind: 'navigate', href: '/notices/new', label: 'a new notice', permission: 'notices.create' };
  }
  if (has(text, 'open request', 'pending request', 'maintenance request', 'requests')) {
    return { kind: 'navigate', href: '/maintenance?status=OPEN', label: 'open maintenance requests', permission: 'maintenance.read' };
  }
  if (has(text, 'notice', 'announcement')) return { kind: 'navigate', href: '/notices', label: 'notices', permission: 'notices.read' };
  if (has(text, 'report', 'analytics', 'statistics')) return { kind: 'navigate', href: '/reports', label: 'reports', permission: 'reports.read' };
  if (has(text, 'vacant', 'empty flat', 'available flat')) {
    return { kind: 'navigate', href: '/flats?status=VACANT', label: 'vacant flats', permission: 'property.read' };
  }
  if (has(text, 'occupied')) {
    return { kind: 'navigate', href: '/flats?status=OCCUPIED', label: 'occupied flats', permission: 'property.read' };
  }
  if (has(text, 'under maintenance', 'maintenance flat')) {
    return { kind: 'navigate', href: '/flats?status=UNDER_MAINTENANCE', label: 'flats under maintenance', permission: 'property.read' };
  }
  if (has(text, 'attendance')) {
    return { kind: 'navigate', href: '/attendance', label: 'staff attendance', permission: 'attendance.read' };
  }
  if (has(text, 'dashboard', 'home')) return { kind: 'navigate', href: '/dashboard', label: 'the dashboard' };
  if (has(text, 'resident')) return { kind: 'navigate', href: '/residents', label: 'residents', permission: 'residents.read' };
  if (has(text, 'flat', 'apartment', 'building', 'unit')) {
    return { kind: 'navigate', href: '/flats', label: 'flats', permission: 'property.read' };
  }
  if (has(text, 'staff', 'employee', 'guard', 'security', 'housekeeping')) {
    return { kind: 'navigate', href: '/staff', label: 'staff', permission: 'staff.read' };
  }
  if (has(text, 'setting', 'society profile')) {
    return { kind: 'navigate', href: '/settings/society', label: 'society settings', permission: 'societies.update' };
  }

  return { kind: 'unknown' };
}

export const SUGGESTIONS = [
  'Society overview',
  'Find vacant flats',
  'How many open requests?',
  'Open staff attendance',
];
