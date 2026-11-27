import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  TRACKER_MONTHS,
  WEEKDAY_HEADERS,
  getMondayFirstWeekday,
  isSundayDate,
  isWorkingDayKey,
  toDateKey,
} from '../utils/calendar';
import { getEntryStatus } from '../utils/calculations';
import { formatINR } from '../utils/format';

interface MonthlyCalendarProps {
  selectedMonthIndex: number;
  onSelectMonthIndex: (index: number) => void;
  entries: Record<string, number>;
  dailyTarget: number;
  todayKey: string;
  onSelectDate: (dateKey: string) => void;
}

function formatCompactINR(amount: number): string {
  if (amount === 0) return '₹0';
  if (amount >= 1000) {
    const k = amount / 1000;
    return Number.isInteger(k) ? `₹${k}k` : `₹${k.toFixed(1)}k`;
  }
  return `₹${amount}`;
}

export function MonthlyCalendar({
  selectedMonthIndex,
  onSelectMonthIndex,
  entries,
  dailyTarget,
  todayKey,
  onSelectDate,
}: MonthlyCalendarProps) {
  const month = TRACKER_MONTHS[selectedMonthIndex];
  const leadingEmptyCells = getMondayFirstWeekday(month.year, month.month, 1);

  const cells: Array<{ day: number | null }> = [];
  for (let i = 0; i < leadingEmptyCells; i++) {
    cells.push({ day: null });
  }
  for (let d = 1; d <= month.totalDaysInMonth; d++) {
    cells.push({ day: d });
  }

  let monthSaved = 0;
  let monthWorkingDays = 0;
  for (let d = month.activeStartDay; d <= month.activeEndDay; d++) {
    const key = toDateKey(month.year, month.month, d);
    if (isWorkingDayKey(key)) {
      monthWorkingDays++;
      if (entries[key] !== undefined) {
        monthSaved += entries[key];
      }
    }
  }
  const monthTarget = monthWorkingDays * dailyTarget;

  return (
    <section className="rounded-md border border-[#27272a] bg-[#141417] p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] pb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-[#f4f4f5]">Daily Savings Calendar</h2>
          <p className="mt-0.5 text-xs text-[#a1a1aa] tabular-nums">
            {month.label}: {formatINR(monthSaved)} / {formatINR(monthTarget)} ({monthWorkingDays}d)
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={selectedMonthIndex === 0}
            onClick={() => onSelectMonthIndex(selectedMonthIndex - 1)}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded border border-[#27272a] bg-[#1c1c21] text-[#d4d4d8] hover:border-[#3f3f46] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex rounded border border-[#27272a] bg-[#0c0c0e] p-0.5">
            {TRACKER_MONTHS.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMonthIndex(idx)}
                className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                  idx === selectedMonthIndex
                    ? 'bg-[#27272a] text-[#f4f4f5]'
                    : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                }`}
              >
                {m.shortLabel.split(' ')[0]}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={selectedMonthIndex === TRACKER_MONTHS.length - 1}
            onClick={() => onSelectMonthIndex(selectedMonthIndex + 1)}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded border border-[#27272a] bg-[#1c1c21] text-[#d4d4d8] hover:border-[#3f3f46] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEKDAY_HEADERS.map((dayName) => (
          <div
            key={dayName}
            className={`py-1 text-center text-[11px] font-medium ${
              dayName === 'Sun' ? 'text-[#52525b]' : 'text-[#a1a1aa]'
            }`}
          >
            {dayName}
          </div>
        ))}

        {cells.map((cell, idx) => {
          if (cell.day === null) {
            return <div key={`empty-${idx}`} className="min-h-[48px] sm:min-h-[58px]" />;
          }

          const dateKey = toDateKey(month.year, month.month, cell.day);
          const sunday = isSundayDate(month.year, month.month, cell.day);
          const inActiveRange =
            cell.day >= month.activeStartDay && cell.day <= month.activeEndDay;
          const isToday = dateKey === todayKey;

          if (!inActiveRange || sunday) {
            return (
              <div
                key={dateKey}
                className="flex min-h-[48px] flex-col justify-between rounded border border-[#1c1c21] bg-[#0f0f12] p-1.5 text-[#52525b] sm:min-h-[58px] sm:p-2"
                aria-disabled="true"
              >
                <span className="text-[11px] font-medium tabular-nums">{cell.day}</span>
                <span className="truncate text-[10px] text-[#52525b]">
                  {sunday ? 'Rest' : '—'}
                </span>
              </div>
            );
          }

          const amount = entries[dateKey];
          const status = getEntryStatus(amount, dailyTarget);

          let cellClasses =
            'border-[#27272a] bg-[#18181b] text-[#e4e4e7] hover:border-[#3f3f46]';
          let amountColor = 'text-[#71717a]';

          if (status === 'target') {
            cellClasses =
              'border-[#22c55e]/50 bg-[#22c55e]/15 text-[#f4f4f5] hover:border-[#22c55e]';
            amountColor = 'text-[#4ade80]';
          } else if (status === 'partial') {
            cellClasses =
              'border-[#eab308]/45 bg-[#eab308]/12 text-[#f4f4f5] hover:border-[#eab308]';
            amountColor = 'text-[#facc15]';
          } else if (status === 'zero') {
            cellClasses =
              'border-[#3f3f46] bg-[#1c1c21] text-[#a1a1aa] hover:border-[#52525b]';
            amountColor = 'text-[#a1a1aa]';
          }

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(dateKey)}
              className={`flex min-h-[48px] flex-col justify-between rounded border p-1.5 text-left transition-colors sm:min-h-[58px] sm:p-2 ${cellClasses} ${
                isToday ? 'ring-1 ring-[#f4f4f5]/50' : ''
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-[11px] font-medium tabular-nums sm:text-xs">
                  {cell.day}
                </span>
                {isToday && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f4f4f5]" title="Today" />
                )}
              </div>
              <span className={`truncate text-[10px] font-medium tabular-nums sm:text-xs ${amountColor}`}>
                {amount !== undefined ? formatCompactINR(amount) : '—'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#27272a] pt-2 text-[11px] text-[#a1a1aa]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs border border-[#22c55e]/60 bg-[#22c55e]/20" />
          Target ({formatCompactINR(dailyTarget)}+)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs border border-[#eab308]/60 bg-[#eab308]/20" />
          Partial
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs border border-[#3f3f46] bg-[#1c1c21]" />
          ₹0
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs border border-[#27272a] bg-[#18181b]" />
          Unrecorded
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs border border-[#1c1c21] bg-[#0f0f12]" />
          Sun
        </span>
      </div>
    </section>
  );
}
