export const SUPER_ADMIN_EMAIL = 'puia4mlbb@gmail.com';

export const KTP_GROUPS = [
  'Petera Group',
  'Johana Group',
  'Paula Group',
  'Timothea Group',
] as const;

export type KtpGroupName = (typeof KTP_GROUPS)[number];

export type ProgramCategory = 'Inkhawm' | 'Fellowship';

export type HruaituSection = 'Branch' | 'Branch Committee' | 'Group';

export interface ExtraChanvoItem {
  role: string;
  name: string;
}

export interface NoticeDoc {
  id: string;
  title: string;
  date: string;
  description: string;
  photoUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroupNewsDoc {
  id: string;
  groupName: string;
  title: string;
  date: string;
  description: string;
  photoUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProgramDoc {
  id: string;
  title: string;
  category: string;
  date: string;
  time?: string;
  venue?: string;
  hruaitu?: string;
  tantu?: string;
  tawngtairual?: string;
  speakerRole?: string;
  thusawitu?: string;
  thupui?: string;
  miHlatePualaTawngtai?: string;
  bibleChhiarRualHruaitu?: string;
  extraChanvos?: unknown;
  notePawimawh?: string;
  featured?: boolean;
  sortOrder?: number;
}

export interface HruaituDoc {
  id: string;
  section: string;
  groupName?: string;
  name: string;
  role: string;
  subCommitteeRole?: string;
  phone?: string;
  photoUrl?: string;
  sortOrder?: number;
}

export interface NunTuihalteTanDoc {
  id: string;
  name: string;
  role: string;
  phone?: string;
  note?: string;
  photoUrl?: string;
  sortOrder?: number;
}

export interface AuthorizedAdminDoc {
  id: string;
  email: string;
  label?: string;
}

export interface MissionaryDoc {
  id: string;
  name: string;
  groupName: string;
  chhuahKum: string;
  awmMeknaHmun: string;
  note?: string;
  photoUrl?: string;
  sortOrder?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroupMemberDinhmunDoc {
  id: string;
  groupName: KtpGroupName | string;
  mipa: number;
  hmeichhia: number;
  boralMipa: number;
  boralHmeichhia: number;
  inneiMipa: number;
  inneiHmeichhia: number;
  inneiBiakInHawng: number;
  inneiHmunDang: number;
  sortOrder?: number;
  updatedAt?: unknown;
}

export interface BranchDinhmunDoc {
  mipa: number;
  hmeichhia: number;
  boralMipa: number;
  boralHmeichhia: number;
  inneiMipa: number;
  inneiHmeichhia: number;
  inneiBiakInHawng: number;
  inneiHmunDang: number;
  updatedAt?: unknown;
}

export type ThemeOption =
  | 'system'
  | 'brown_bear'
  | 'dark_espresso'
  | 'ktp_sky'
  | 'warm_olive';

export interface NotificationPreferences {
  enabled: boolean;
  branchNews: boolean;
  groupNews: boolean;
  programs: boolean;
  favoriteGroup: 'All' | KtpGroupName;
}

export type AppTab =
  | 'home'
  | 'about'
  | 'notices'
  | 'group_news'
  | 'programs'
  | 'hruaitute'
  | 'member_dinhmun'
  | 'missionary'
  | 'nun_tuihalte_tan'
  | 'settings'
  | 'admin';

export function normalizeGroupName(raw?: string): KtpGroupName | string {
  if (!raw) return '';
  const lower = raw.trim().toLowerCase();
  if (lower.includes('petera')) return 'Petera Group';
  if (lower.includes('johana')) return 'Johana Group';
  if (lower.includes('paula')) return 'Paula Group';
  if (lower.includes('timothea')) return 'Timothea Group';
  return raw.trim();
}

export function normalizeHruaituSection(raw?: string): HruaituSection {
  const lower = (raw ?? '').trim().toLowerCase();
  if (lower.includes('committee')) return 'Branch Committee';
  if (lower.includes('group')) return 'Group';
  return 'Branch';
}

export function normalizeExtraChanvos(raw: unknown): ExtraChanvoItem[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === 'string') {
          const parts = item.split(':');
          if (parts.length >= 2) {
            return { role: parts[0].trim(), name: parts.slice(1).join(':').trim() };
          }
          return { role: 'Chanvo', name: item.trim() };
        }
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          const role = String(obj.role ?? obj.label ?? obj.title ?? obj.chanvo ?? '').trim();
          const name = String(obj.name ?? obj.person ?? obj.assignee ?? obj.value ?? '').trim();
          if (role || name) return { role: role || 'Chanvo', name };
        }
        return null;
      })
      .filter((item): item is ExtraChanvoItem => Boolean(item && (item.role || item.name)));
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(':');
        if (parts.length >= 2) {
          return { role: parts[0].trim(), name: parts.slice(1).join(':').trim() };
        }
        return { role: 'Chanvo', name: line };
      });
  }
  return [];
}

export function timestampToMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof val === 'object') {
    const obj = val as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === 'function') return obj.toMillis();
    if (typeof obj.seconds === 'number') return obj.seconds * 1000;
  }
  return 0;
}

export function formatDisplayDate(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    const obj = val as { toDate?: () => Date; seconds?: number };
    const d =
      typeof obj.toDate === 'function'
        ? obj.toDate()
        : typeof obj.seconds === 'number'
          ? new Date(obj.seconds * 1000)
          : null;
    if (d && !Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return String(val);
}

export function formatPhoneForTel(phone?: string): string {
  if (!phone) return '';
  return phone.replace(/[^\d+]/g, '');
}

export function formatPhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    digits = '91' + digits.slice(1);
  } else if (digits.length === 10) {
    digits = '91' + digits;
  }
  return `https://wa.me/${digits}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
