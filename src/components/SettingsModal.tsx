import { useRef, useState } from 'react';
import { Download, Upload, X, RotateCcw } from 'lucide-react';
import type { TrackerSettings, TrackerState } from '../types';
import { formatINR, parseAmountInput } from '../utils/format';
import { generateCSV, validateAndNormalizeState } from '../utils/storage';

interface SettingsModalProps {
  state: TrackerState;
  calendarPeriodTarget: number;
  onUpdateSettings: (patch: Partial<TrackerSettings>) => void;
  onRestoreState: (restored: TrackerState) => void;
  onResetAll: () => void;
  onClose: () => void;
}

export function SettingsModal({
  state,
  calendarPeriodTarget,
  onUpdateSettings,
  onRestoreState,
  onResetAll,
  onClose,
}: SettingsModalProps) {
  const [dailyTarget, setDailyTarget] = useState(String(state.settings.dailyTarget));
  const [overallTarget, setOverallTarget] = useState(String(state.settings.overallTarget));
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const d = parseAmountInput(dailyTarget);
    const o = parseAmountInput(overallTarget);
    if (!d || d <= 0 || !o || o <= 0) {
      setFeedback({ type: 'err', text: 'All targets must be positive numbers.' });
      return;
    }
    onUpdateSettings({ dailyTarget: d, overallTarget: o });
    setFeedback({ type: 'ok', text: 'Targets updated.' });
  };

  const handleExportCSV = () => {
    const csv = generateCSV(state);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'savings-tracker-dec2026-feb2027.csv';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: 'CSV exported.' });
  };

  const handleExportJSON = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'savings-tracker-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: 'JSON backup downloaded.' });
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const normalized = validateAndNormalizeState(parsed);
        if (!normalized) {
          setFeedback({ type: 'err', text: 'Invalid backup file format.' });
          return;
        }
        onRestoreState(normalized);
        setDailyTarget(String(normalized.settings.dailyTarget));
        setOverallTarget(String(normalized.settings.overallTarget));
        setFeedback({ type: 'ok', text: 'Backup restored successfully.' });
      } catch {
        setFeedback({ type: 'err', text: 'Failed to parse JSON backup file.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-lg border border-[#27272a] bg-[#141417] p-4 sm:max-w-md sm:rounded-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
          <h2 id="settings-title" className="text-sm font-semibold text-[#f4f4f5]">
            Settings & Data Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded border border-[#27272a] text-[#a1a1aa] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-3 rounded border px-3 py-2 text-xs ${
              feedback.type === 'ok'
                ? 'border-[#22c55e]/40 bg-[#22c55e]/10 text-[#4ade80]'
                : 'border-red-500/40 bg-red-500/10 text-red-400'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSaveTargets} className="mt-3 space-y-3 border-b border-[#27272a] pb-4">
          <h3 className="text-xs font-medium uppercase tracking-wider text-[#a1a1aa]">
            Savings Targets
          </h3>

          <div>
            <label htmlFor="s-daily" className="mb-1 block text-xs text-[#a1a1aa]">
              Daily Working-Day Target (₹)
            </label>
            <input
              id="s-daily"
              type="number"
              min="1"
              step="any"
              value={dailyTarget}
              onChange={(e) => setDailyTarget(e.target.value)}
              className="w-full rounded border border-[#27272a] bg-[#0c0c0e] px-3 py-2 text-xs text-[#f4f4f5] tabular-nums focus:border-[#22c55e] focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="s-overall" className="text-xs text-[#a1a1aa]">
                Overall Savings Target (₹)
              </label>
              <button
                type="button"
                onClick={() => setOverallTarget(String(calendarPeriodTarget))}
                className="text-[11px] text-[#4ade80] hover:underline"
              >
                Use calendar target ({formatINR(calendarPeriodTarget)})
              </button>
            </div>
            <input
              id="s-overall"
              type="number"
              min="1"
              step="any"
              value={overallTarget}
              onChange={(e) => setOverallTarget(e.target.value)}
              className="w-full rounded border border-[#27272a] bg-[#0c0c0e] px-3 py-2 text-xs text-[#f4f4f5] tabular-nums focus:border-[#22c55e] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded bg-[#22c55e] py-2 text-xs font-semibold text-[#0c0c0e] hover:bg-[#16a34a]"
          >
            Save Targets
          </button>
        </form>

        <div className="mt-4 space-y-2.5 border-b border-[#27272a] pb-4">
          <h3 className="text-xs font-medium uppercase tracking-wider text-[#a1a1aa]">
            Export & Backup
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded border border-[#27272a] bg-[#1c1c21] px-3 text-xs font-medium text-[#f4f4f5] hover:border-[#3f3f46]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportJSON}
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded border border-[#27272a] bg-[#1c1c21] px-3 text-xs font-medium text-[#f4f4f5] hover:border-[#3f3f46]"
            >
              <Download className="h-3.5 w-3.5" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded border border-[#27272a] bg-[#1c1c21] px-3 text-xs font-medium text-[#f4f4f5] hover:border-[#3f3f46]"
            >
              <Upload className="h-3.5 w-3.5" />
              Restore JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJSON}
              className="hidden"
            />
          </div>
        </div>

        <div className="mt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded border border-red-500/30 bg-red-500/10 px-3 text-xs font-medium text-red-400 hover:bg-red-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Data
            </button>
          ) : (
            <div className="rounded border border-red-500/40 bg-red-500/10 p-3">
              <p className="text-xs text-red-300">
                This will erase all saved daily entries, allocations, and custom milestones. Continue?
              </p>
              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded border border-[#27272a] bg-[#141417] px-3 py-1.5 text-xs text-[#d4d4d8]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    setFeedback({ type: 'ok', text: 'All data reset to defaults.' });
                  }}
                  className="rounded bg-red-500 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
