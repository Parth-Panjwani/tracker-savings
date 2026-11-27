import { useState } from 'react';
import { Check, Plus, Trash2, Pencil } from 'lucide-react';
import type { MilestoneEvaluation } from '../types';
import { formatShortDate } from '../utils/calendar';
import { formatINR, parseAmountInput } from '../utils/format';

interface MilestoneTrackerProps {
  evaluations: MilestoneEvaluation[];
  onAddMilestone: (amount: number, label?: string) => void;
  onUpdateMilestone: (id: string, amount: number, label?: string) => void;
  onRemoveMilestone: (id: string) => void;
}

export function MilestoneTracker({
  evaluations,
  onAddMilestone,
  onUpdateMilestone,
  onRemoveMilestone,
}: MilestoneTrackerProps) {
  const [newLabel, setNewLabel] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAmountInput(newAmount);
    if (parsed === null || parsed <= 0) {
      setError('Enter a positive milestone amount.');
      return;
    }
    if (evaluations.some((m) => m.amount === parsed)) {
      setError('This milestone amount already exists.');
      return;
    }
    onAddMilestone(parsed, newLabel.trim() || undefined);
    setNewLabel('');
    setNewAmount('');
    setError(null);
  };

  const handleSaveEdit = (id: string) => {
    const parsed = parseAmountInput(editAmount);
    if (parsed === null || parsed <= 0) {
      setError('Enter a positive milestone amount.');
      return;
    }
    onUpdateMilestone(id, parsed, editLabel.trim() || undefined);
    setEditingId(null);
    setEditLabel('');
    setEditAmount('');
    setError(null);
  };

  const completedCount = evaluations.filter((m) => m.completed).length;

  return (
    <section className="rounded-md border border-[#27272a] bg-[#141417] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] pb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-[#f4f4f5]">Milestones</h2>
          <p className="mt-0.5 text-xs text-[#a1a1aa] tabular-nums">
            {completedCount} of {evaluations.length} reached
          </p>
        </div>

        <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            placeholder="Label (optional)"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className="h-8 w-28 rounded border border-[#27272a] bg-[#0c0c0e] px-2 text-xs text-[#f4f4f5] placeholder-[#52525b] focus:border-[#22c55e] focus:outline-none"
          />
          <input
            type="number"
            inputMode="decimal"
            min="1"
            step="any"
            placeholder="₹ amount"
            value={newAmount}
            onChange={(e) => {
              setNewAmount(e.target.value);
              setError(null);
            }}
            className="h-8 w-24 rounded border border-[#27272a] bg-[#0c0c0e] px-2 text-xs text-[#f4f4f5] placeholder-[#52525b] tabular-nums focus:border-[#22c55e] focus:outline-none"
          />
          <button
            type="submit"
            className="flex h-8 items-center gap-1 rounded border border-[#27272a] bg-[#1c1c21] px-2.5 text-xs font-medium text-[#f4f4f5] hover:border-[#3f3f46]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>

      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

      <div className="mt-2.5 divide-y divide-[#27272a] rounded border border-[#27272a] bg-[#0c0c0e]">
        {evaluations.map((m) => (
          <div
            key={m.id}
            className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs ${
              m.isNext ? 'bg-[#22c55e]/8' : ''
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-xs border ${
                  m.completed
                    ? 'border-[#22c55e] bg-[#22c55e] text-[#0c0c0e]'
                    : m.isNext
                    ? 'border-[#22c55e]'
                    : 'border-[#3f3f46]'
                }`}
              >
                {m.completed && <Check className="h-3 w-3 stroke-[3]" />}
              </span>

              {editingId === m.id ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="Label"
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    className="h-7 w-24 rounded border border-[#27272a] bg-[#141417] px-2 text-xs text-[#f4f4f5] focus:border-[#22c55e] focus:outline-none"
                  />
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="h-7 w-24 rounded border border-[#27272a] bg-[#141417] px-2 text-xs text-[#f4f4f5] tabular-nums focus:border-[#22c55e] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(m.id)}
                    className="rounded bg-[#22c55e] px-2 py-1 text-[11px] font-medium text-[#0c0c0e]"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setError(null);
                    }}
                    className="rounded border border-[#27272a] px-2 py-1 text-[11px] text-[#a1a1aa]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span
                    className={`font-medium tabular-nums ${
                      m.completed
                        ? 'text-[#a1a1aa] line-through'
                        : m.isNext
                        ? 'text-[#f4f4f5]'
                        : 'text-[#d4d4d8]'
                    }`}
                  >
                    {formatINR(m.amount)}
                  </span>
                  {m.label && (
                    <span className="text-[11px] text-[#71717a]">{m.label}</span>
                  )}
                  {m.isNext && (
                    <span className="rounded-xs border border-[#22c55e]/40 bg-[#22c55e]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#4ade80]">
                      Next
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 tabular-nums">
              {m.completed ? (
                <span className="text-[11px] text-[#4ade80]">Reached</span>
              ) : (
                <span className="text-[11px] text-[#a1a1aa]">
                  Need {formatINR(m.remaining)}
                  {m.estimatedDate ? ` · Est. ${formatShortDate(m.estimatedDate)}` : ''}
                </span>
              )}

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(m.id);
                    setEditLabel(m.label ?? '');
                    setEditAmount(String(m.amount));
                    setError(null);
                  }}
                  aria-label={`Edit milestone ${m.amount}`}
                  className="p-1 text-[#71717a] hover:text-[#f4f4f5]"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                {evaluations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveMilestone(m.id)}
                    aria-label={`Remove milestone ${m.amount}`}
                    className="p-1 text-[#71717a] hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
