import type { MonthSummary } from '../types';
import { formatINR, formatPercent } from '../utils/format';

interface MonthlySummaryProps {
  summaries: MonthSummary[];
}

export function MonthlySummary({ summaries }: MonthlySummaryProps) {
  return (
    <section className="rounded-md border border-[#27272a] bg-[#141417] p-4">
      <h2 className="text-sm font-semibold text-[#f4f4f5]">Monthly Summary</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
        {summaries.map((m) => (
          <div
            key={m.monthId}
            className="rounded border border-[#27272a] bg-[#0c0c0e] p-3"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#f4f4f5]">{m.label}</h3>
              <span className="text-xs font-medium text-[#22c55e] tabular-nums">
                {formatPercent(m.percentCompleted)}
              </span>
            </div>

            <div className="mt-2 flex items-baseline justify-between text-xs tabular-nums">
              <span className="text-base font-semibold text-[#f4f4f5]">{formatINR(m.saved)}</span>
              <span className="text-[#71717a]">of {formatINR(m.target)}</span>
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#27272a]">
              <div
                className="h-full bg-[#22c55e]"
                style={{ width: `${m.percentCompleted}%` }}
              />
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-[#27272a] pt-2.5 text-[11px] tabular-nums">
              <div className="flex justify-between">
                <dt className="text-[#71717a]">Working days</dt>
                <dd className="text-[#d4d4d8]">{m.workingDays}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#71717a]">Entries</dt>
                <dd className="text-[#d4d4d8]">{m.daysWithEntries}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#71717a]">Target met</dt>
                <dd className="text-[#4ade80]">{m.daysMeetingTarget}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#71717a]">Partial</dt>
                <dd className="text-[#facc15]">{m.partialDays}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#71717a]">Zero / missed</dt>
                <dd className="text-[#a1a1aa]">{m.zeroDays}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#71717a]">Remaining</dt>
                <dd className="text-[#d4d4d8]">{formatINR(m.remaining)}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
