import type {
  EmiReserve,
  EntryStatus,
  Milestone,
  MilestoneEvaluation,
  MonthConfig,
  MonthSummary,
  ObligationItem,
  ReserveStatus,
  SavingsAllocation,
  TrackerState,
} from '../types';
import {
  PERIOD_END,
  PERIOD_START,
  TRACKER_MONTHS,
  addWorkingDays,
  getAllWorkingDayKeys,
  isWorkingDayKey,
  parseDateKey,
  toDateKey,
} from './calendar';

export function getEntryStatus(amount: number | undefined, dailyTarget: number): EntryStatus {
  if (amount === undefined) return 'unrecorded';
  if (amount <= 0) return 'zero';
  if (amount < dailyTarget) return 'partial';
  return 'target';
}

export function calculateGrossDailySavings(entries: Record<string, number>): number {
  let total = 0;
  for (const [dateKey, amount] of Object.entries(entries)) {
    if (isWorkingDayKey(dateKey) && Number.isFinite(amount) && amount > 0) {
      total += amount;
    }
  }
  return Math.round(total * 100) / 100;
}

export function calculateCalendarPeriodTarget(dailyTarget: number): {
  totalWorkingDays: number;
  fullPeriodTarget: number;
} {
  const workingDays = getAllWorkingDayKeys().length;
  return {
    totalWorkingDays: workingDays,
    fullPeriodTarget: Math.round(workingDays * dailyTarget * 100) / 100,
  };
}

export function calculateMonthSummary(
  month: MonthConfig,
  entries: Record<string, number>,
  dailyTarget: number
): MonthSummary {
  let workingDays = 0;
  let saved = 0;
  let daysWithEntries = 0;
  let daysMeetingTarget = 0;
  let partialDays = 0;
  let zeroDays = 0;
  let unrecordedDays = 0;

  for (let day = month.activeStartDay; day <= month.activeEndDay; day++) {
    const key = toDateKey(month.year, month.month, day);
    if (!isWorkingDayKey(key)) continue;

    workingDays++;
    const value = entries[key];
    const status = getEntryStatus(value, dailyTarget);

    if (value !== undefined) {
      daysWithEntries++;
      saved += value;
    }

    if (status === 'target') daysMeetingTarget++;
    else if (status === 'partial') partialDays++;
    else if (status === 'zero') zeroDays++;
    else unrecordedDays++;
  }

  saved = Math.round(saved * 100) / 100;
  const target = Math.round(workingDays * dailyTarget * 100) / 100;
  const remaining = Math.max(0, Math.round((target - saved) * 100) / 100);
  const percentCompleted = target > 0 ? Math.min(100, (saved / target) * 100) : 0;

  return {
    monthId: month.id,
    label: month.label,
    shortLabel: month.shortLabel,
    workingDays,
    target,
    saved,
    daysWithEntries,
    daysMeetingTarget,
    partialDays,
    zeroDays,
    unrecordedDays,
    remaining,
    percentCompleted,
  };
}

export function calculateAllMonthSummaries(
  entries: Record<string, number>,
  dailyTarget: number
): MonthSummary[] {
  return TRACKER_MONTHS.map((m) => calculateMonthSummary(m, entries, dailyTarget));
}

export interface PaceMetrics {
  recordedWorkingDaysCount: number;
  recentPacePerWorkingDay: number | null;
  overallAveragePerWorkingDay: number | null;
}

export function calculatePaceMetrics(entries: Record<string, number>): PaceMetrics {
  const workingKeys = getAllWorkingDayKeys();
  const recordedValues: number[] = [];

  for (const key of workingKeys) {
    if (entries[key] !== undefined) {
      recordedValues.push(entries[key]);
    }
  }

  if (recordedValues.length === 0) {
    return {
      recordedWorkingDaysCount: 0,
      recentPacePerWorkingDay: null,
      overallAveragePerWorkingDay: null,
    };
  }

  const totalSum = recordedValues.reduce((acc, v) => acc + v, 0);
  const overallAvg = totalSum / recordedValues.length;

  const recentSlice = recordedValues.slice(-7);
  const recentSum = recentSlice.reduce((acc, v) => acc + v, 0);
  const recentAvg = recentSum / recentSlice.length;

  return {
    recordedWorkingDaysCount: recordedValues.length,
    recentPacePerWorkingDay: recentAvg > 0 ? recentAvg : null,
    overallAveragePerWorkingDay: overallAvg > 0 ? overallAvg : null,
  };
}

export function estimateDateForAmount(
  targetAmount: number,
  currentSavings: number,
  entries: Record<string, number>,
  referenceDateKey: string
): string | null {
  if (currentSavings >= targetAmount) return null;

  const pace = calculatePaceMetrics(entries);
  if (pace.recordedWorkingDaysCount < 2 || !pace.recentPacePerWorkingDay) {
    return null;
  }

  const remaining = targetAmount - currentSavings;
  const workingDaysNeeded = Math.ceil(remaining / pace.recentPacePerWorkingDay);
  if (workingDaysNeeded > 365) return null;

  const anchorDate = referenceDateKey > PERIOD_START ? referenceDateKey : PERIOD_START;
  const { year, month, day } = parseDateKey(anchorDate);
  void new Date(year, month, day);
  return addWorkingDays(anchorDate, workingDaysNeeded);
}

export function evaluateMilestones(
  milestones: Milestone[],
  currentSavings: number,
  entries: Record<string, number>,
  referenceDateKey: string
): MilestoneEvaluation[] {
  const sorted = [...milestones].sort((a, b) => a.amount - b.amount);
  let nextFound = false;

  return sorted.map((m) => {
    const completed = currentSavings >= m.amount;
    const isNext = !completed && !nextFound;
    if (isNext) {
      nextFound = true;
    }

    const remaining = Math.max(0, Math.round((m.amount - currentSavings) * 100) / 100);
    const progressPercent = m.amount > 0 ? Math.min(100, (currentSavings / m.amount) * 100) : 100;
    const estimatedDate = !completed
      ? estimateDateForAmount(m.amount, currentSavings, entries, referenceDateKey)
      : null;

    return {
      id: m.id,
      label: m.label,
      amount: m.amount,
      completed,
      isNext,
      remaining,
      progressPercent,
      estimatedDate,
    };
  });
}

export function getReserveStatus(reserve: EmiReserve): ReserveStatus {
  if (reserve.funded <= 0) return 'Not funded';
  if (reserve.funded < reserve.target) return 'Partially funded';
  return 'Fully funded';
}

export interface FinancialSummary {
  grossDailySavings: number;
  totalObligationsPaid: number;
  totalCustomAllocated: number;
  totalMovedFromTrackedSavings: number;
  netAvailableCash: number;
  projectedSavingsByFeb15: number | null;
}

export function calculateProjectedSavingsByFeb15(
  entries: Record<string, number>,
  grossDailySavings: number,
  referenceDateKey: string
): number | null {
  const pace = calculatePaceMetrics(entries);
  if (pace.recordedWorkingDaysCount === 0 || !pace.recentPacePerWorkingDay) {
    return null;
  }

  const workingKeys = getAllWorkingDayKeys();
  const anchor = referenceDateKey > PERIOD_START ? referenceDateKey : PERIOD_START;

  if (anchor > PERIOD_END) {
    return grossDailySavings;
  }

  const remainingUnrecordedWorkingDays = workingKeys.filter(
    (key) => key >= anchor && entries[key] === undefined
  ).length;

  const projected =
    grossDailySavings + remainingUnrecordedWorkingDays * pace.recentPacePerWorkingDay;
  return Math.round(projected * 100) / 100;
}

export function calculateFinancialSummary(
  state: TrackerState,
  referenceDateKey: string
): FinancialSummary {
  const grossDailySavings = calculateGrossDailySavings(state.entries);

  const totalObligationsPaid = state.obligations
    .filter((o: ObligationItem) => o.status === 'paid')
    .reduce((sum, o) => sum + o.amount, 0);

  const obligationsPaidFromTrackedSavings = state.obligations
    .filter((o: ObligationItem) => o.status === 'paid' && o.paidFromTrackedSavings)
    .reduce((sum, o) => sum + o.amount, 0);

  const totalCustomAllocated = state.allocations.reduce(
    (sum: number, a: SavingsAllocation) => sum + a.amount,
    0
  );

  const customAllocatedFromTrackedSavings = state.allocations
    .filter((a: SavingsAllocation) => a.deductFromSavings)
    .reduce((sum: number, a: SavingsAllocation) => sum + a.amount, 0);

  const reserveFundedFromTrackedSavings = state.emiReserve.fundedFromTrackedSavings
    ? state.emiReserve.funded
    : 0;

  const totalMovedFromTrackedSavings = Math.round(
    (obligationsPaidFromTrackedSavings +
      customAllocatedFromTrackedSavings +
      reserveFundedFromTrackedSavings) *
      100
  ) / 100;

  const netAvailableCash = Math.max(
    0,
    Math.round((state.startingCash + grossDailySavings - totalMovedFromTrackedSavings) * 100) / 100
  );

  const projectedSavingsByFeb15 = calculateProjectedSavingsByFeb15(
    state.entries,
    grossDailySavings,
    referenceDateKey
  );

  return {
    grossDailySavings,
    totalObligationsPaid: Math.round(totalObligationsPaid * 100) / 100,
    totalCustomAllocated: Math.round(totalCustomAllocated * 100) / 100,
    totalMovedFromTrackedSavings,
    netAvailableCash,
    projectedSavingsByFeb15,
  };
}
