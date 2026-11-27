import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { formatDisplayDate } from '../utils/calendar';
import { formatINR, parseAmountInput } from '../utils/format';

interface DailySavingsEditorProps {
  dateKey: string;
  currentAmount: number | undefined;
  dailyTarget: number;
  onSave: (dateKey: string, amount: number) => void;
  onClear: (dateKey: string) => void;
  onClose: () => void;
}

const QUICK_AMOUNTS = [0, 5000, 7500, 10000];

export function DailySavingsEditor({
  dateKey,
  currentAmount,
  dailyTarget,
  onSave,
  onClear,
  onClose,
}: DailySavingsEditorProps) {
  const [inputValue, setInputValue] = useState<string>(
    currentAmount !== undefined ? String(currentAmount) : ''
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInputValue(currentAmount !== undefined ? String(currentAmount) : '');
    setError(null);
  }, [dateKey, currentAmount]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleQuickSelect = (amount: number) => {
    setInputValue(String(amount));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAmountInput(inputValue);
    if (parsed === null) {
      setError('Enter a valid non-negative amount (e.g. 10000 or 0).');
      return;
    }
    onSave(dateKey, parsed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-date-heading"
      onClick={onClose}
    >
      <div
        className="w-full rounded-t-lg border border-[#27272a] bg-[#141417] p-4 sm:max-w-sm sm:rounded-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#27272a] pb-3">
          <div>
            <h2 id="editor-date-heading" className="text-sm font-semibold text-[#f4f4f5]">
              {formatDisplayDate(dateKey)}
            </h2>
            <p className="mt-0.5 text-xs text-[#a1a1aa] tabular-nums">
              Target: {formatINR(dailyTarget)} ·{' '}
              {currentAmount !== undefined
                ? `Recorded: ${formatINR(currentAmount)}`
                : 'Unrecorded'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="flex h-8 w-8 items-center justify-center rounded border border-[#27272a] text-[#a1a1aa] hover:bg-[#1c1c21] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#a1a1aa]">Quick select</p>
            <div className="grid grid-cols-4 gap-1.5">
              {QUICK_AMOUNTS.map((amt) => {
                const isSelected = inputValue !== '' && Number(inputValue) === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickSelect(amt)}
                    className={`min-h-[42px] rounded border px-2 text-xs font-medium tabular-nums transition-colors ${
                      isSelected
                        ? 'border-[#22c55e] bg-[#22c55e]/15 text-[#f4f4f5]'
                        : 'border-[#27272a] bg-[#1c1c21] text-[#d4d4d8] hover:border-[#3f3f46]'
                    }`}
                  >
                    {formatINR(amt)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="custom-amount" className="mb-1.5 block text-xs font-medium text-[#a1a1aa]">
              Amount saved (₹)
            </label>
            <input
              id="custom-amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="Enter amount (e.g. 10000)"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setError(null);
              }}
              autoFocus
              className="w-full rounded border border-[#27272a] bg-[#0c0c0e] px-3 py-2.5 text-sm text-[#f4f4f5] placeholder-[#52525b] tabular-nums focus:border-[#22c55e] focus:outline-none"
            />
            {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {currentAmount !== undefined ? (
              <button
                type="button"
                onClick={() => {
                  onClear(dateKey);
                  onClose();
                }}
                className="min-h-[40px] rounded border border-[#27272a] px-3 text-xs font-medium text-[#a1a1aa] hover:border-[#3f3f46] hover:text-[#f4f4f5]"
              >
                Clear entry
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded border border-[#27272a] px-3 text-xs font-medium text-[#a1a1aa] hover:text-[#f4f4f5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded bg-[#22c55e] px-4 text-xs font-semibold text-[#0c0c0e] hover:bg-[#16a34a]"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
