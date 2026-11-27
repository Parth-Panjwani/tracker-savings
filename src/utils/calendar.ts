import type { MonthConfig } from '../types';

export const PERIOD_START = '2026-12-01';
export const PERIOD_END = '2027-02-15';

export const TRACKER_MONTHS: MonthConfig[] = [
  {
    id: '2026-12',
    year: 2026,
    month: 11,
    label: 'December 2026',
    shortLabel: 'Dec 2026',
    activeStartDay: 1,
    activeEndDay: 31,
    totalDaysInMonth: 31,
  },
  {
    id: '2027-01',
    year: 2027,
    month: 0,
    label: 'January 2027',
    shortLabel: 'Jan 2027',
    activeStartDay: 1,
    activeEndDay: 31,
    totalDaysInMonth: 31,
  },
  {
    id: '2027-02',
    year: 2027,
    month: 1,
    label: 'February 2027',
    shortLabel: 'Feb 2027',
    activeStartDay: 1,
    activeEndDay: 15,
    totalDaysInMonth: 28,
  },
];

export const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function toDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateKey.split('-').map(Number);
  return { year: y, month: m - 1, day: d };
}

export function isSundayDate(year: number, monthIndex: number, day: number): boolean {
  return new Date(year, monthIndex, day).getDay() === 0;
}

export function isWithinSavingsPeriod(dateKey: string): boolean {
  return dateKey >= PERIOD_START && dateKey <= PERIOD_END;
}

export function isWorkingDayKey(dateKey: string): boolean {
  if (!isWithinSavingsPeriod(dateKey)) return false;
  const { year, month, day } = parseDateKey(dateKey);
  return !isSundayDate(year, month, day);
}

/**
 * Returns Monday-first weekday index: Mon=0, Tue=1, ..., Sun=6
 */
export function getMondayFirstWeekday(year: number, monthIndex: number, day: number): number {
  const jsDay = new Date(year, monthIndex, day).getDay();
  return (jsDay + 6) % 7;
}

export function formatDisplayDate(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  const date = new Date(year, month, day);
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  const date = new Date(year, month, day);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayDateKey(now: Date = new Date()): string {
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getAllWorkingDayKeys(): string[] {
  const keys: string[] = [];
  for (const m of TRACKER_MONTHS) {
    for (let day = m.activeStartDay; day <= m.activeEndDay; day++) {
      const key = toDateKey(m.year, m.month, day);
      if (isWorkingDayKey(key)) {
        keys.push(key);
      }
    }
  }
  return keys;
}

export function addWorkingDays(startDateKey: string, workingDaysCount: number): string {
  const { year, month, day } = parseDateKey(startDateKey);
  const cursor = new Date(year, month, day);
  let remaining = workingDaysCount;

  while (remaining > 0) {
    cursor.setDate(cursor.getDate() + 1);
    if (cursor.getDay() !== 0) {
      remaining--;
    }
  }

  return toDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
}
