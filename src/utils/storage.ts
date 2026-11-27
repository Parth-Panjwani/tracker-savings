import type { Milestone, ObligationItem, SavingsAllocation, TrackerState } from '../types';
import { getAllWorkingDayKeys, isWorkingDayKey, parseDateKey, toDateKey, TRACKER_MONTHS } from './calendar';

export const STORAGE_KEY = 'savings_tracker_state_v1';
export const CURRENT_SCHEMA_VERSION = 1;

export const DEFAULT_MILESTONES: Milestone[] = [
  50000, 100000, 150000, 200000, 250000, 300000, 350000, 400000, 450000, 500000, 550000,
].map((amount, index) => ({
  id: `m-${index + 1}`,
  amount,
}));

export const DEFAULT_OBLIGATIONS: ObligationItem[] = [
  {
    id: 'cc-bill-dec',
    title: 'Credit-card bill',
    amount: 40000,
    dueDate: '2026-12-09',
    status: 'pending',
    paidDate: null,
    paidFromTrackedSavings: false,
  },
  {
    id: 'emi-jan',
    title: 'January EMI',
    amount: 40000,
    dueDate: '2027-01-01',
    status: 'pending',
    paidDate: null,
    paidFromTrackedSavings: false,
  },
  {
    id: 'emi-feb',
    title: 'February EMI',
    amount: 40000,
    dueDate: '2027-02-01',
    status: 'pending',
    paidDate: null,
    paidFromTrackedSavings: false,
  },
];

export function createDefaultState(): TrackerState {
  return {
    version: CURRENT_SCHEMA_VERSION,
    entries: {},
    settings: {
      dailyTarget: 10000,
      overallTarget: 550000,
    },
    milestones: DEFAULT_MILESTONES.map((m) => ({ ...m })),
    startingCash: 100000,
    obligations: DEFAULT_OBLIGATIONS.map((o) => ({ ...o })),
    allocations: [],
    emiReserve: {
      target: 120000,
      funded: 0,
      fundedFromTrackedSavings: false,
      purpose: 'March, April and May 2027 EMIs',
    },
  };
}

function isValidNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

export function validateAndNormalizeState(raw: unknown): TrackerState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const fallback = createDefaultState();

  // Validate entries
  const normalizedEntries: Record<string, number> = {};
  if (obj.entries && typeof obj.entries === 'object') {
    for (const [key, value] of Object.entries(obj.entries as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && isWorkingDayKey(key) && isValidNumber(value)) {
        normalizedEntries[key] = Math.round(value * 100) / 100;
      }
    }
  }

  // Validate settings
  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Record<string, unknown>;

  const settings = {
    dailyTarget: isValidNumber(rawSettings.dailyTarget) && rawSettings.dailyTarget > 0
      ? rawSettings.dailyTarget
      : fallback.settings.dailyTarget,
    overallTarget: isValidNumber(rawSettings.overallTarget) && rawSettings.overallTarget > 0
      ? rawSettings.overallTarget
      : fallback.settings.overallTarget,
  };

  // Validate milestones
  let milestones = fallback.milestones;
  if (Array.isArray(obj.milestones)) {
    const validMilestones = obj.milestones
      .filter(
        (m): m is Milestone =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as Milestone).id === 'string' &&
          isValidNumber((m as Milestone).amount) &&
          (m as Milestone).amount > 0
      )
      .map((m) => ({
        id: m.id,
        label: typeof m.label === 'string' && m.label.trim() ? m.label.trim() : undefined,
        amount: Math.round(m.amount * 100) / 100,
      }));
    if (validMilestones.length > 0) {
      milestones = validMilestones;
    }
  }

  // Validate obligations
  let obligations = fallback.obligations;
  if (Array.isArray(obj.obligations)) {
    const validObligations = obj.obligations
      .filter(
        (o): o is ObligationItem =>
          Boolean(o) &&
          typeof o === 'object' &&
          typeof (o as ObligationItem).id === 'string' &&
          typeof (o as ObligationItem).title === 'string' &&
          isValidNumber((o as ObligationItem).amount) &&
          typeof (o as ObligationItem).dueDate === 'string'
      )
      .map((o) => ({
        id: o.id,
        title: o.title,
        amount: Math.round(o.amount * 100) / 100,
        dueDate: o.dueDate,
        status: o.status === 'paid' ? ('paid' as const) : ('pending' as const),
        paidDate: typeof o.paidDate === 'string' ? o.paidDate : null,
        paidFromTrackedSavings: Boolean(o.paidFromTrackedSavings),
      }));
    if (validObligations.length > 0) {
      obligations = validObligations;
    }
  }

  // Validate custom allocations ("sliding away" saved money)
  let allocations: SavingsAllocation[] = [];
  if (Array.isArray(obj.allocations)) {
    allocations = obj.allocations
      .filter(
        (a): a is SavingsAllocation =>
          Boolean(a) &&
          typeof a === 'object' &&
          typeof (a as SavingsAllocation).id === 'string' &&
          typeof (a as SavingsAllocation).label === 'string' &&
          isValidNumber((a as SavingsAllocation).amount)
      )
      .map((a) => ({
        id: a.id,
        label: a.label.trim(),
        amount: Math.round(a.amount * 100) / 100,
        date: typeof a.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.date) ? a.date : '2026-12-01',
        deductFromSavings: Boolean(a.deductFromSavings),
      }));
  }

  // Validate EMI reserve
  const rawReserve = (obj.emiReserve && typeof obj.emiReserve === 'object'
    ? obj.emiReserve
    : {}) as Record<string, unknown>;
  const emiReserve = {
    target: isValidNumber(rawReserve.target) ? rawReserve.target : fallback.emiReserve.target,
    funded: isValidNumber(rawReserve.funded) ? rawReserve.funded : fallback.emiReserve.funded,
    fundedFromTrackedSavings: Boolean(rawReserve.fundedFromTrackedSavings),
    purpose:
      typeof rawReserve.purpose === 'string' && rawReserve.purpose.trim()
        ? rawReserve.purpose
        : fallback.emiReserve.purpose,
  };

  const startingCash = isValidNumber(obj.startingCash) ? obj.startingCash : fallback.startingCash;

  return {
    version: CURRENT_SCHEMA_VERSION,
    entries: normalizedEntries,
    settings,
    milestones,
    startingCash,
    obligations,
    allocations,
    emiReserve,
  };
}

export function loadState(): { state: TrackerState; error: string | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createDefaultState(), error: null };
    }
    const parsed = JSON.parse(raw);
    const normalized = validateAndNormalizeState(parsed);
    if (!normalized) {
      return {
        state: createDefaultState(),
        error: 'Stored data was invalid and has been reset to defaults.',
      };
    }
    return { state: normalized, error: null };
  } catch {
    return {
      state: createDefaultState(),
      error: 'Could not read stored data (corrupted JSON). Loaded default state.',
    };
  }
}

export function saveState(state: TrackerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function generateCSV(state: TrackerState): string {
  const header = 'Date,Weekday,Status,Saved_INR,Target_INR';
  const rows: string[] = [header];
  const workingKeys = getAllWorkingDayKeys();

  for (const m of TRACKER_MONTHS) {
    for (let day = m.activeStartDay; day <= m.activeEndDay; day++) {
      const key = toDateKey(m.year, m.month, day);
      const { year, month, day: d } = parseDateKey(key);
      const weekday = new Date(year, month, d).toLocaleDateString('en-US', { weekday: 'long' });

      if (!workingKeys.includes(key)) {
        rows.push(`${key},${weekday},Rest Day (Sunday),0,0`);
        continue;
      }

      const amount = state.entries[key];
      let status = 'Unrecorded';
      if (amount !== undefined) {
        if (amount === 0) status = 'Zero';
        else if (amount < state.settings.dailyTarget) status = 'Partial';
        else status = 'Target Achieved';
      }

      rows.push(`${key},${weekday},${status},${amount ?? ''},${state.settings.dailyTarget}`);
    }
  }

  return rows.join('\n');
}
