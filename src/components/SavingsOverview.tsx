import type { MilestoneEvaluation } from '../types';
import { formatShortDate } from '../utils/calendar';
import { formatINR, formatPercent } from '../utils/format';

interface SavingsOverviewProps {
  grossDailySavings: number;
  overallTarget: number;
  calendarPeriodTarget: number;
  totalWorkingDays: number;
  nextMilestone: MilestoneEvaluation | null;
  recordedDaysCount: number;
}

export function SavingsOverview({
  grossDailySavings,
  overallTarget,
  calendarPeriodTarget,
  totalWorkingDays,
  nextMilestone,
  recordedDaysCount,
}: SavingsOverviewProps) {
  const remaining = Math.max(0, overallTarget - grossDailySavings);
  const percent = overallTarget > 0 ? Math.min(100, (grossDailySavings / overallTarget) * 100) : 0;
  const rawPercent = overallTarget > 0 ? (grossDailySavings / overallTarget) * 100 : 0;

  return (
    <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {/* Main Savings Progress */}
      <div className="rounded-md border border-[#27272a] bg-[#141417] p-3.5 lg:col-span-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#a1a1aa]">
              Accumulated Daily Savings
            </p>
            <p className="mt-0.5 text-2xl font-semibold tracking-tight text-[#f4f4f5] tabular-nums">
              {formatINR(grossDailySavings)}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-[#a1a1aa]">
              Target: <span className="font-medium text-[#f4f4f5] tabular-nums">{formatINR(overallTarget)}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#71717a] tabular-nums">
              Full period ({totalWorkingDays}d): {formatINR(calendarPeriodTarget)} · {recordedDaysCount}d recorded
            </p>
          </div>
        </div>

        <div className="mt-2.5">
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#27272a]">
            <div
              className="h-full bg-[#22c55e] transition-[width] duration-200"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums">
            <span className="font-medium text-[#22c55e]">
              {formatPercent(rawPercent)}
            </span>
            <span className="text-[#a1a1aa]">
              Remaining: <span className="font-medium text-[#f4f4f5]">{formatINR(remaining)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Next Milestone */}
      <div className="flex flex-col justify-between rounded-md border border-[#27272a] bg-[#141417] p-3.5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#a1a1aa]">
            Next Milestone
          </p>
          {nextMilestone ? (
            <>
              <div className="mt-0.5 flex items-baseline gap-2">
                <p className="text-xl font-semibold tracking-tight text-[#f4f4f5] tabular-nums">
                  {formatINR(nextMilestone.amount)}
                </p>
                {nextMilestone.label && (
                  <span className="truncate text-xs text-[#a1a1aa]">{nextMilestone.label}</span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#a1a1aa] tabular-nums">
                Need <span className="font-medium text-[#f4f4f5]">{formatINR(nextMilestone.remaining)}</span>
              </p>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-sm bg-[#27272a]">
                <div
                  className="h-full bg-[#22c55e]"
                  style={{ width: `${nextMilestone.progressPercent}%` }}
                />
              </div>
            </>
          ) : (
            <p className="mt-1.5 text-sm font-medium text-[#22c55e]">
              All milestones completed
            </p>
          )}
        </div>

        <div className="mt-2.5 border-t border-[#27272a] pt-2 text-[11px]">
          <span className="text-[#71717a]">Est. completion: </span>
          {nextMilestone ? (
            nextMilestone.estimatedDate ? (
              <span className="font-medium text-[#f4f4f5]">
                {formatShortDate(nextMilestone.estimatedDate)}
              </span>
            ) : (
              <span className="text-[#71717a]">Insufficient pace data</span>
            )
          ) : (
            <span className="text-[#22c55e]">Done</span>
          )}
        </div>
      </div>
    </section>
  );
}
