import { PeriodPreset } from '../types';

export interface DateRange {
  start: string; // YYYY-MM-DD inclusive
  end: string;   // YYYY-MM-DD inclusive
  label: string;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Safely return YYYY-MM-DD for a Date in a given IANA timezone (defaults to Asia/Kolkata).
 * Falls back to local offset if Intl timezone formatting fails on older runtimes.
 */
export function getLocalDateString(date: Date = new Date(), timezone = 'Asia/Kolkata'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback for Asia/Kolkata (+05:30) or device local
    if (timezone === 'Asia/Kolkata') {
      const ist = new Date(date.getTime() + 330 * 60 * 1000);
      return ist.toISOString().slice(0, 10);
    }
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTimeString(date: Date = new Date(), timezone = 'Asia/Kolkata'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const h = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const min = parts.find((p) => p.type === 'minute')?.value ?? '00';
    return `${h === '24' ? '00' : h}:${min}`;
  } catch {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month1Based: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month1Based - 1] ?? 30;
}

export function parseISODate(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  return { year: y || 2026, month: m || 1, day: d || 1 };
}

export function makeISODate(year: number, month1Based: number, day: number): string {
  return `${year}-${String(month1Based).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function getMonthRange(monthKey: string): { start: string; end: string } {
  const [y, m] = monthKey.split('-').map(Number);
  const lastDay = getDaysInMonth(y, m);
  return {
    start: makeISODate(y, m, 1),
    end: makeISODate(y, m, lastDay),
  };
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const total = y * 12 + (m - 1) + delta;
  const newY = Math.floor(total / 12);
  const newM = (total % 12) + 1;
  return `${newY}-${String(newM).padStart(2, '0')}`;
}

export function addDays(dateStr: string, delta: number): string {
  const { year, month, day } = parseISODate(dateStr);
  const dt = new Date(Date.UTC(year, month - 1, day + delta));
  return dt.toISOString().slice(0, 10);
}

export function diffDays(fromDate: string, toDate: string): number {
  const a = parseISODate(fromDate);
  const b = parseISODate(toDate);
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86400000);
}

export function getDayOfWeek(dateStr: string): number {
  const { year, month, day } = parseISODate(dateStr);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
}

export function formatMonthLabel(monthKey: string, long = true): string {
  const [y, m] = monthKey.split('-').map(Number);
  const name = (long ? MONTH_LONG : MONTH_SHORT)[(m || 1) - 1] ?? '';
  return `${name} ${y}`;
}

export function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTH_SHORT[(m || 1) - 1] ?? ''} '${String(y).slice(2)}`;
}

export function formatDateDisplay(dateStr: string, includeYear = true): string {
  const { year, month, day } = parseISODate(dateStr);
  const m = MONTH_SHORT[month - 1] ?? '';
  return includeYear ? `${day} ${m} ${year}` : `${day} ${m}`;
}

export function formatDayHeader(dateStr: string, todayStr: string): string {
  if (dateStr === todayStr) return 'Today';
  if (dateStr === addDays(todayStr, -1)) return 'Yesterday';
  const dow = DAY_SHORT[getDayOfWeek(dateStr)];
  return `${dow}, ${formatDateDisplay(dateStr, dateStr.slice(0, 4) !== todayStr.slice(0, 4))}`;
}

export function formatTimeDisplay(time24: string): string {
  const [hStr, mStr] = (time24 || '00:00').split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getPeriodRange(
  preset: PeriodPreset,
  todayStr: string,
  customRange?: { start: string; end: string }
): DateRange {
  const { year, month } = parseISODate(todayStr);
  switch (preset) {
    case 'today':
      return { start: todayStr, end: todayStr, label: 'Today' };
    case 'yesterday': {
      const y = addDays(todayStr, -1);
      return { start: y, end: y, label: 'Yesterday' };
    }
    case 'this_week': {
      const dow = getDayOfWeek(todayStr);
      // Monday-based week for India
      const daysSinceMon = dow === 0 ? 6 : dow - 1;
      const start = addDays(todayStr, -daysSinceMon);
      const end = addDays(start, 6);
      return { start, end, label: 'This Week' };
    }
    case 'this_month': {
      const mk = `${year}-${String(month).padStart(2, '0')}`;
      const r = getMonthRange(mk);
      return { ...r, label: formatMonthLabel(mk, true) };
    }
    case 'previous_month': {
      const mk = shiftMonth(`${year}-${String(month).padStart(2, '0')}`, -1);
      const r = getMonthRange(mk);
      return { ...r, label: formatMonthLabel(mk, true) };
    }
    case 'this_year':
      return { start: `${year}-01-01`, end: `${year}-12-31`, label: `${year}` };
    case 'custom': {
      const start = customRange?.start ?? getMonthRange(getMonthKey(todayStr)).start;
      const end = customRange?.end ?? todayStr;
      return start <= end
        ? { start, end, label: `${formatDateDisplay(start)} – ${formatDateDisplay(end)}` }
        : { start: end, end: start, label: `${formatDateDisplay(end)} – ${formatDateDisplay(start)}` };
    }
  }
}

export function isDateInRange(dateStr: string, start: string, end: string): boolean {
  const d = dateStr.slice(0, 10);
  return d >= start && d <= end;
}

export function getCalendarMatrix(monthKey: string): (string | null)[][] {
  const [year, month] = monthKey.split('-').map(Number);
  const firstDate = makeISODate(year, month, 1);
  const firstDow = getDayOfWeek(firstDate); // 0=Sun
  const totalDays = getDaysInMonth(year, month);
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(makeISODate(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function formatRelativeUpdated(isoTimestamp?: string | null): string {
  if (!isoTimestamp) return 'Never updated';
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return 'Unknown';
  const diffMs = Date.now() - dt.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDateDisplay(isoTimestamp.slice(0, 10));
}

export function getGreeting(timezone = 'Asia/Kolkata'): string {
  const hourStr = getLocalTimeString(new Date(), timezone).slice(0, 2);
  const hour = Number(hourStr);
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
