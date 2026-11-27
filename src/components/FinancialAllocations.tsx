import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { EmiReserve, ObligationItem, SavingsAllocation } from '../types';
import type { FinancialSummary } from '../utils/calculations';
import { getReserveStatus } from '../utils/calculations';
import { formatShortDate, getTodayDateKey } from '../utils/calendar';
import { formatINR, parseAmountInput } from '../utils/format';

interface FinancialAllocationsProps {
  startingCash: number;
  obligations: ObligationItem[];
  allocations: SavingsAllocation[];
  emiReserve: EmiReserve;
  summary: FinancialSummary;
  onUpdateStartingCash: (amount: number) => void;
  onUpdateObligation: (id: string, patch: Partial<ObligationItem>) => void;
  onAddAllocation: (item: Omit<SavingsAllocation, 'id'>) => void;
  onRemoveAllocation: (id: string) => void;
  onToggleAllocationDeduct: (id: string, deduct: boolean) => void;
  onUpdateEmiReserve: (patch: Partial<EmiReserve>) => void;
}

export function FinancialAllocations({
  startingCash,
  obligations,
  allocations,
  emiReserve,
  summary,
  onUpdateStartingCash,
  onUpdateObligation,
  onAddAllocation,
  onRemoveAllocation,
  onToggleAllocationDeduct,
  onUpdateEmiReserve,
}: FinancialAllocationsProps) {
  const [editingCash, setEditingCash] = useState(false);
  const [cashInput, setCashInput] = useState(String(startingCash));
  const [reserveInput, setReserveInput] = useState(String(emiReserve.funded));

  const [allocLabel, setAllocLabel] = useState('');
  const [allocAmount, setAllocAmount] = useState('');
  const [allocDeduct, setAllocDeduct] = useState(true);
  const [allocError, setAllocError] = useState<string | null>(null);

  const reserveStatus = getReserveStatus(emiReserve);

  const handleSaveStartingCash = () => {
    const parsed = parseAmountInput(cashInput);
    if (parsed !== null) {
      onUpdateStartingCash(parsed);
      setEditingCash(false);
    }
  };

  const handleReserveSave = () => {
    const parsed = parseAmountInput(reserveInput);
    if (parsed !== null) {
      onUpdateEmiReserve({ funded: parsed });
    } else {
      setReserveInput(String(emiReserve.funded));
    }
  };

  const handleAddAllocation = (e: React.FormEvent) => {
    e.preventDefault();
    const label = allocLabel.trim();
    const amount = parseAmountInput(allocAmount);
    if (!label) {
      setAllocError('Enter where this money is going (e.g. Liquid Fund, Family, FD).');
      return;
    }
    if (amount === null || amount <= 0) {
      setAllocError('Enter a positive amount.');
      return;
    }
    onAddAllocation({
      label,
      amount,
      date: getTodayDateKey(),
      deductFromSavings: allocDeduct,
    });
    setAllocLabel('');
    setAllocAmount('');
    setAllocError(null);
  };

  return (
    <section className="rounded-md border border-[#27272a] bg-[#141417] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] pb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-[#f4f4f5]">Money Allocations & Obligations</h2>
          <p className="mt-0.5 text-xs text-[#71717a]">
            Track where your saved money is moved or allocated, separate from daily savings.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#a1a1aa]">Starting Cash:</span>
          {!editingCash ? (
            <>
              <span className="font-semibold text-[#f4f4f5] tabular-nums">
                {formatINR(startingCash)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCashInput(String(startingCash));
                  setEditingCash(true);
                }}
                className="rounded border border-[#27272a] px-2 py-0.5 text-[11px] text-[#a1a1aa] hover:text-[#f4f4f5]"
              >
                Edit
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                step="any"
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value)}
                className="h-7 w-24 rounded border border-[#27272a] bg-[#0c0c0e] px-2 text-xs text-[#f4f4f5] tabular-nums focus:border-[#22c55e] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveStartingCash}
                className="h-7 rounded bg-[#22c55e] px-2 text-[11px] font-medium text-[#0c0c0e]"
              >
                Save
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Three Summary Figures */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded border border-[#27272a] bg-[#0c0c0e] p-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#a1a1aa]">
            Gross Daily Savings
          </p>
          <p className="mt-0.5 text-base font-semibold text-[#f4f4f5] tabular-nums">
            {formatINR(summary.grossDailySavings)}
          </p>
        </div>
        <div className="rounded border border-[#27272a] bg-[#0c0c0e] p-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#a1a1aa]">
            Moved / Paid from Savings
          </p>
          <p className="mt-0.5 text-base font-semibold text-[#f4f4f5] tabular-nums">
            {formatINR(summary.totalMovedFromTrackedSavings)}
          </p>
        </div>
        <div className="rounded border border-[#27272a] bg-[#0c0c0e] p-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#a1a1aa]">
            Net Unallocated Cash
          </p>
          <p className="mt-0.5 text-base font-semibold text-[#4ade80] tabular-nums">
            {formatINR(summary.netAvailableCash)}
          </p>
        </div>
      </div>

      {/* Where I'm Sliding Away My Saved Money */}
      <div className="mt-3">
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[#a1a1aa]">
          Where Saved Money Is Going
        </h3>

        <form onSubmit={handleAddAllocation} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Destination (e.g. Liquid Fund, FD, Debt)"
            value={allocLabel}
            onChange={(e) => {
              setAllocLabel(e.target.value);
              setAllocError(null);
            }}
            className="h-8 min-w-[180px] flex-1 rounded border border-[#27272a] bg-[#0c0c0e] px-2.5 text-xs text-[#f4f4f5] placeholder-[#52525b] focus:border-[#22c55e] focus:outline-none"
          />
          <input
            type="number"
            inputMode="decimal"
            min="1"
            step="any"
            placeholder="₹ amount"
            value={allocAmount}
            onChange={(e) => {
              setAllocAmount(e.target.value);
              setAllocError(null);
            }}
            className="h-8 w-28 rounded border border-[#27272a] bg-[#0c0c0e] px-2.5 text-xs text-[#f4f4f5] placeholder-[#52525b] tabular-nums focus:border-[#22c55e] focus:outline-none"
          />
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#a1a1aa]">
            <input
              type="checkbox"
              checked={allocDeduct}
              onChange={(e) => setAllocDeduct(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#22c55e]"
            />
            Deduct from net cash
          </label>
          <button
            type="submit"
            className="flex h-8 items-center gap-1 rounded bg-[#22c55e] px-3 text-xs font-semibold text-[#0c0c0e] hover:bg-[#16a34a]"
          >
            <Plus className="h-3.5 w-3.5" />
            Record
          </button>
        </form>

        {allocError && <p className="mt-1.5 text-xs text-red-400">{allocError}</p>}

        {allocations.length > 0 ? (
          <div className="mt-2 divide-y divide-[#27272a] rounded border border-[#27272a] bg-[#0c0c0e]">
            {allocations.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-medium text-[#f4f4f5]">{a.label}</span>
                  <span className="font-semibold text-[#d4d4d8] tabular-nums">
                    {formatINR(a.amount)}
                  </span>
                  <span className="text-[11px] text-[#71717a]">{formatShortDate(a.date)}</span>
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#a1a1aa]">
                    <input
                      type="checkbox"
                      checked={a.deductFromSavings}
                      onChange={(e) => onToggleAllocationDeduct(a.id, e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#22c55e]"
                    />
                    Deducted
                  </label>
                  <button
                    type="button"
                    onClick={() => onRemoveAllocation(a.id)}
                    aria-label={`Remove ${a.label}`}
                    className="p-1 text-[#71717a] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 rounded border border-dashed border-[#27272a] px-3 py-2 text-xs text-[#71717a]">
            No custom allocations recorded yet. Use the form above to log where you move your saved money.
          </p>
        )}
      </div>

      {/* Scheduled Obligations & EMI Reserve */}
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div>
          <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-[#a1a1aa]">
            Scheduled Obligations
          </h3>
          <div className="divide-y divide-[#27272a] rounded border border-[#27272a] bg-[#0c0c0e]">
            {obligations.map((item) => {
              const isPaid = item.status === 'paid';
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#f4f4f5]">{item.title}</span>
                      <span className="font-semibold text-[#f4f4f5] tabular-nums">
                        {formatINR(item.amount)}
                      </span>
                      <span
                        className={`rounded-xs px-1.5 py-0.5 text-[10px] font-medium ${
                          isPaid
                            ? 'bg-[#22c55e]/15 text-[#4ade80]'
                            : 'bg-[#27272a] text-[#a1a1aa]'
                        }`}
                      >
                        {isPaid ? 'Paid' : 'Pending'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#71717a]">
                      Due {formatShortDate(item.dueDate)}
                      {isPaid && item.paidDate ? ` · Paid ${formatShortDate(item.paidDate)}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex cursor-pointer items-center gap-1 text-[11px] text-[#a1a1aa]">
                      <input
                        type="checkbox"
                        checked={item.paidFromTrackedSavings}
                        onChange={(e) =>
                          onUpdateObligation(item.id, {
                            paidFromTrackedSavings: e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 accent-[#22c55e]"
                      />
                      Deduct
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateObligation(item.id, {
                          status: isPaid ? 'pending' : 'paid',
                          paidDate: isPaid ? null : item.paidDate ?? item.dueDate,
                        })
                      }
                      className={`rounded border px-2 py-1 text-[11px] font-medium ${
                        isPaid
                          ? 'border-[#27272a] bg-[#1c1c21] text-[#d4d4d8]'
                          : 'border-[#22c55e]/50 bg-[#22c55e]/15 text-[#4ade80]'
                      }`}
                    >
                      {isPaid ? 'Undo' : 'Mark Paid'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-[#a1a1aa]">
            EMI Reserve ({reserveStatus})
          </h3>
          <div className="rounded border border-[#27272a] bg-[#0c0c0e] p-3 text-xs">
            <p className="text-[#a1a1aa]">
              Target: <span className="font-medium text-[#f4f4f5] tabular-nums">{formatINR(emiReserve.target)}</span> · {emiReserve.purpose}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <input
                type="number"
                min="0"
                step="any"
                value={reserveInput}
                onChange={(e) => setReserveInput(e.target.value)}
                onBlur={handleReserveSave}
                className="h-8 w-28 rounded border border-[#27272a] bg-[#141417] px-2 text-xs text-[#f4f4f5] tabular-nums focus:border-[#22c55e] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleReserveSave}
                className="h-8 rounded border border-[#27272a] bg-[#1c1c21] px-2.5 text-xs font-medium text-[#f4f4f5]"
              >
                Update
              </button>
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#a1a1aa]">
                <input
                  type="checkbox"
                  checked={emiReserve.fundedFromTrackedSavings}
                  onChange={(e) =>
                    onUpdateEmiReserve({ fundedFromTrackedSavings: e.target.checked })
                  }
                  className="h-3.5 w-3.5 accent-[#22c55e]"
                />
                Deduct from net cash
              </label>
            </div>
            <p className="mt-2 text-[11px] text-[#71717a] tabular-nums">
              Remaining to fund: {formatINR(Math.max(0, emiReserve.target - emiReserve.funded))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
