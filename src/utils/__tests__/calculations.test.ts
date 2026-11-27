import { describe, expect, it } from 'vitest';
import {
  calculateAllMonthSummaries,
  calculateCalendarPeriodTarget,
  calculateFinancialSummary,
  calculateGrossDailySavings,
  evaluateMilestones,
  getEntryStatus,
  getReserveStatus,
} from '../calculations';
import { isWorkingDayKey } from '../calendar';
import { formatINR, parseAmountInput } from '../format';
import { createDefaultState, validateAndNormalizeState } from '../storage';

describe('Calendar & Working Day Calculations', () => {
  it('calculates exact working days per month and full period target', () => {
    const summaries = calculateAllMonthSummaries({}, 10000);
    expect(summaries).toHaveLength(3);

    expect(summaries[0].workingDays).toBe(27);
    expect(summaries[0].target).toBe(270000);

    expect(summaries[1].workingDays).toBe(26);
    expect(summaries[1].target).toBe(260000);

    expect(summaries[2].workingDays).toBe(13);
    expect(summaries[2].target).toBe(130000);

    const period = calculateCalendarPeriodTarget(10000);
    expect(period.totalWorkingDays).toBe(66);
    expect(period.fullPeriodTarget).toBe(660000);
  });

  it('excludes Sundays and dates outside 1 Dec 2026 – 15 Feb 2027', () => {
    expect(isWorkingDayKey('2026-12-06')).toBe(false);
    expect(isWorkingDayKey('2026-12-01')).toBe(true);
    expect(isWorkingDayKey('2027-02-15')).toBe(true);
    expect(isWorkingDayKey('2027-02-16')).toBe(false);
  });
});

describe('Sample Entries & Zero vs Unrecorded', () => {
  it('computes ₹22,500 for sample entries and distinguishes ₹0 from unrecorded', () => {
    const entries: Record<string, number> = {
      '2026-12-01': 10000,
      '2026-12-02': 5000,
      '2026-12-03': 7500,
      '2026-12-04': 0,
    };

    expect(calculateGrossDailySavings(entries)).toBe(22500);
    expect(getEntryStatus(entries['2026-12-01'], 10000)).toBe('target');
    expect(getEntryStatus(entries['2026-12-02'], 10000)).toBe('partial');
    expect(getEntryStatus(entries['2026-12-04'], 10000)).toBe('zero');
    expect(getEntryStatus(entries['2026-12-05'], 10000)).toBe('unrecorded');

    const [dec] = calculateAllMonthSummaries(entries, 10000);
    expect(dec.saved).toBe(22500);
    expect(dec.daysWithEntries).toBe(4);
    expect(dec.daysMeetingTarget).toBe(1);
    expect(dec.partialDays).toBe(2);
    expect(dec.zeroDays).toBe(1);
    expect(dec.unrecordedDays).toBe(23);
    expect(dec.remaining).toBe(247500);
  });
});

describe('Milestones & Money Allocations', () => {
  it('supports labeled milestones and avoids misleading dates on insufficient data', () => {
    const state = createDefaultState();
    state.milestones[0].label = 'Emergency Buffer';
    state.entries = { '2026-12-01': 10000 };

    const evals = evaluateMilestones(state.milestones, 10000, state.entries, '2026-12-01');
    expect(evals[0].amount).toBe(50000);
    expect(evals[0].label).toBe('Emergency Buffer');
    expect(evals[0].isNext).toBe(true);
    expect(evals[0].remaining).toBe(40000);
    expect(evals[0].estimatedDate).toBeNull();
  });

  it('tracks custom money allocations and obligations without double-counting', () => {
    const state = createDefaultState();
    state.entries = {
      '2026-12-01': 10000,
      '2026-12-02': 10000,
    };

    // Pay CC bill without deducting from tracked savings
    state.obligations[0].status = 'paid';
    state.obligations[0].paidDate = '2026-12-09';
    state.obligations[0].paidFromTrackedSavings = false;

    // Slide ₹15,000 into a Liquid Fund and deduct from net cash
    state.allocations.push({
      id: 'alloc-1',
      label: 'Liquid Fund',
      amount: 15000,
      date: '2026-12-02',
      deductFromSavings: true,
    });

    const summary = calculateFinancialSummary(state, '2026-12-02');
    expect(summary.grossDailySavings).toBe(20000);
    expect(summary.totalObligationsPaid).toBe(40000);
    expect(summary.totalCustomAllocated).toBe(15000);
    expect(summary.totalMovedFromTrackedSavings).toBe(15000);
    // Starting cash ₹1,00,000 + ₹20,000 - ₹15,000 = ₹1,05,000
    expect(summary.netAvailableCash).toBe(105000);

    state.emiReserve.funded = 30000;
    expect(getReserveStatus(state.emiReserve)).toBe('Partially funded');
  });
});

describe('Input Parsing, Formatting & Storage Validation', () => {
  it('safely parses whole/decimal amounts and rejects negative values', () => {
    expect(parseAmountInput('10000')).toBe(10000);
    expect(parseAmountInput('7500.50')).toBe(7500.5);
    expect(parseAmountInput('0')).toBe(0);
    expect(parseAmountInput('-500')).toBeNull();
    expect(parseAmountInput('')).toBeNull();
    expect(formatINR(550000)).toBe('₹5,50,000');
  });

  it('validates and normalizes restored state including custom allocations', () => {
    expect(validateAndNormalizeState(null)).toBeNull();
    const restored = validateAndNormalizeState({
      entries: {
        '2026-12-01': 10000,
        '2026-12-06': 5000,
        '2026-12-02': -100,
      },
      allocations: [
        {
          id: 'a1',
          label: 'FD',
          amount: 25000,
          date: '2026-12-03',
          deductFromSavings: true,
        },
      ],
    });
    expect(restored).not.toBeNull();
    expect(restored?.entries).toEqual({ '2026-12-01': 10000 });
    expect(restored?.allocations).toHaveLength(1);
    expect(restored?.allocations[0].label).toBe('FD');
  });
});
