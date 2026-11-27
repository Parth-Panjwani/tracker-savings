import { useEffect, useMemo, useState } from 'react';
import { Settings } from 'lucide-react';
import type {
  EmiReserve,
  ObligationItem,
  SavingsAllocation,
  TrackerSettings,
  TrackerState,
} from './types';
import {
  calculateAllMonthSummaries,
  calculateCalendarPeriodTarget,
  calculateFinancialSummary,
  evaluateMilestones,
} from './utils/calculations';
import { formatShortDate, getTodayDateKey } from './utils/calendar';
import { createDefaultState, loadState, saveState } from './utils/storage';
import { SavingsOverview } from './components/SavingsOverview';
import { MonthlyCalendar } from './components/MonthlyCalendar';
import { DailySavingsEditor } from './components/DailySavingsEditor';
import { MonthlySummary } from './components/MonthlySummary';
import { MilestoneTracker } from './components/MilestoneTracker';
import { FinancialAllocations } from './components/FinancialAllocations';
import { SettingsModal } from './components/SettingsModal';

export function App() {
  const initialLoad = useMemo(() => loadState(), []);
  const [state, setState] = useState<TrackerState>(initialLoad.state);
  const [storageWarning, setStorageWarning] = useState<string | null>(initialLoad.error);

  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(() => {
    const today = getTodayDateKey();
    if (today.startsWith('2027-01')) return 1;
    if (today.startsWith('2027-02')) return 2;
    return 0;
  });

  const [editingDateKey, setEditingDateKey] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const todayKey = useMemo(() => getTodayDateKey(), []);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const calendarTarget = useMemo(
    () => calculateCalendarPeriodTarget(state.settings.dailyTarget),
    [state.settings.dailyTarget]
  );

  const monthSummaries = useMemo(
    () => calculateAllMonthSummaries(state.entries, state.settings.dailyTarget),
    [state.entries, state.settings.dailyTarget]
  );

  const financialSummary = useMemo(
    () => calculateFinancialSummary(state, todayKey),
    [state, todayKey]
  );

  const milestoneEvaluations = useMemo(
    () =>
      evaluateMilestones(
        state.milestones,
        financialSummary.grossDailySavings,
        state.entries,
        todayKey
      ),
    [state.milestones, financialSummary.grossDailySavings, state.entries, todayKey]
  );

  const nextMilestone = useMemo(
    () => milestoneEvaluations.find((m) => m.isNext) ?? null,
    [milestoneEvaluations]
  );

  const recordedDaysCount = useMemo(
    () => monthSummaries.reduce((sum, m) => sum + m.daysWithEntries, 0),
    [monthSummaries]
  );

  const handleSaveEntry = (dateKey: string, amount: number) => {
    setState((prev) => ({
      ...prev,
      entries: {
        ...prev.entries,
        [dateKey]: amount,
      },
    }));
  };

  const handleClearEntry = (dateKey: string) => {
    setState((prev) => {
      const nextEntries = { ...prev.entries };
      delete nextEntries[dateKey];
      return {
        ...prev,
        entries: nextEntries,
      };
    });
  };

  const handleAddMilestone = (amount: number, label?: string) => {
    setState((prev) => ({
      ...prev,
      milestones: [...prev.milestones, { id: `m-${Date.now()}`, amount, label }],
    }));
  };

  const handleUpdateMilestone = (id: string, amount: number, label?: string) => {
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) => (m.id === id ? { ...m, amount, label } : m)),
    }));
  };

  const handleRemoveMilestone = (id: string) => {
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => m.id !== id),
    }));
  };

  const handleUpdateStartingCash = (amount: number) => {
    setState((prev) => ({ ...prev, startingCash: amount }));
  };

  const handleUpdateObligation = (id: string, patch: Partial<ObligationItem>) => {
    setState((prev) => ({
      ...prev,
      obligations: prev.obligations.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    }));
  };

  const handleAddAllocation = (item: Omit<SavingsAllocation, 'id'>) => {
    setState((prev) => ({
      ...prev,
      allocations: [...prev.allocations, { ...item, id: `alloc-${Date.now()}` }],
    }));
  };

  const handleRemoveAllocation = (id: string) => {
    setState((prev) => ({
      ...prev,
      allocations: prev.allocations.filter((a) => a.id !== id),
    }));
  };

  const handleToggleAllocationDeduct = (id: string, deduct: boolean) => {
    setState((prev) => ({
      ...prev,
      allocations: prev.allocations.map((a) =>
        a.id === id ? { ...a, deductFromSavings: deduct } : a
      ),
    }));
  };

  const handleUpdateEmiReserve = (patch: Partial<EmiReserve>) => {
    setState((prev) => ({
      ...prev,
      emiReserve: { ...prev.emiReserve, ...patch },
    }));
  };

  const handleUpdateSettings = (patch: Partial<TrackerSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleResetAll = () => {
    setState(createDefaultState());
  };

  return (
    <div className="min-h-screen bg-[#0c0c0e] text-[#f4f4f5]">
      <div className="mx-auto max-w-5xl px-3 py-4 sm:px-6 sm:py-5">
        <header className="flex items-center justify-between gap-3 border-b border-[#27272a] pb-3">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[#f4f4f5]">
              Savings Tracker
            </h1>
            <p className="text-xs text-[#a1a1aa]">December 2026 – February 2027</p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs text-[#a1a1aa] tabular-nums">
              {formatShortDate(todayKey)}
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings and backup"
              className="flex h-8 w-8 items-center justify-center rounded border border-[#27272a] bg-[#141417] text-[#a1a1aa] hover:border-[#3f3f46] hover:text-[#f4f4f5]"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {storageWarning && (
          <div className="mt-3 flex items-center justify-between rounded border border-[#eab308]/40 bg-[#eab308]/10 px-3 py-2 text-xs text-[#facc15]">
            <span>{storageWarning}</span>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              className="ml-2 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="mt-3.5 space-y-3.5">
          <SavingsOverview
            grossDailySavings={financialSummary.grossDailySavings}
            overallTarget={state.settings.overallTarget}
            calendarPeriodTarget={calendarTarget.fullPeriodTarget}
            totalWorkingDays={calendarTarget.totalWorkingDays}
            nextMilestone={nextMilestone}
            recordedDaysCount={recordedDaysCount}
          />

          <MonthlyCalendar
            selectedMonthIndex={selectedMonthIndex}
            onSelectMonthIndex={setSelectedMonthIndex}
            entries={state.entries}
            dailyTarget={state.settings.dailyTarget}
            todayKey={todayKey}
            onSelectDate={(key) => setEditingDateKey(key)}
          />

          <MonthlySummary summaries={monthSummaries} />

          <MilestoneTracker
            evaluations={milestoneEvaluations}
            onAddMilestone={handleAddMilestone}
            onUpdateMilestone={handleUpdateMilestone}
            onRemoveMilestone={handleRemoveMilestone}
          />

          <FinancialAllocations
            startingCash={state.startingCash}
            obligations={state.obligations}
            allocations={state.allocations}
            emiReserve={state.emiReserve}
            summary={financialSummary}
            onUpdateStartingCash={handleUpdateStartingCash}
            onUpdateObligation={handleUpdateObligation}
            onAddAllocation={handleAddAllocation}
            onRemoveAllocation={handleRemoveAllocation}
            onToggleAllocationDeduct={handleToggleAllocationDeduct}
            onUpdateEmiReserve={handleUpdateEmiReserve}
          />
        </main>
      </div>

      {editingDateKey && (
        <DailySavingsEditor
          dateKey={editingDateKey}
          currentAmount={state.entries[editingDateKey]}
          dailyTarget={state.settings.dailyTarget}
          onSave={handleSaveEntry}
          onClear={handleClearEntry}
          onClose={() => setEditingDateKey(null)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          state={state}
          calendarPeriodTarget={calendarTarget.fullPeriodTarget}
          onUpdateSettings={handleUpdateSettings}
          onRestoreState={(restored) => setState(restored)}
          onResetAll={handleResetAll}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
