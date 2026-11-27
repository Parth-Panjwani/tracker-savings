export type ObligationStatus = 'pending' | 'paid';

export type EntryStatus = 'target' | 'partial' | 'zero' | 'unrecorded';

export type ReserveStatus = 'Not funded' | 'Partially funded' | 'Fully funded';

export interface Milestone {
  id: string;
  label?: string;
  amount: number;
}

export interface ObligationItem {
  id: string;
  title: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: ObligationStatus;
  paidDate: string | null;
  paidFromTrackedSavings: boolean;
}

export interface SavingsAllocation {
  id: string;
  label: string; // Where the saved money is being moved/allocated
  amount: number;
  date: string; // YYYY-MM-DD
  deductFromSavings: boolean;
}

export interface EmiReserve {
  target: number;
  funded: number;
  fundedFromTrackedSavings: boolean;
  purpose: string;
}

export interface TrackerSettings {
  dailyTarget: number;
  overallTarget: number;
}

export interface TrackerState {
  version: number;
  entries: Record<string, number>; // key: YYYY-MM-DD, value: saved amount (>= 0)
  settings: TrackerSettings;
  milestones: Milestone[];
  startingCash: number;
  obligations: ObligationItem[];
  allocations: SavingsAllocation[];
  emiReserve: EmiReserve;
}

export interface MonthConfig {
  id: string; // '2026-12' | '2027-01' | '2027-02'
  year: number;
  month: number; // 0-indexed (11 = Dec, 0 = Jan, 1 = Feb)
  label: string;
  shortLabel: string;
  activeStartDay: number;
  activeEndDay: number;
  totalDaysInMonth: number;
}

export interface MonthSummary {
  monthId: string;
  label: string;
  shortLabel: string;
  workingDays: number;
  target: number;
  saved: number;
  daysWithEntries: number;
  daysMeetingTarget: number;
  partialDays: number;
  zeroDays: number;
  unrecordedDays: number;
  remaining: number;
  percentCompleted: number;
}

export interface MilestoneEvaluation {
  id: string;
  label?: string;
  amount: number;
  completed: boolean;
  isNext: boolean;
  remaining: number;
  progressPercent: number;
  estimatedDate: string | null; // YYYY-MM-DD or null if insufficient data
}
