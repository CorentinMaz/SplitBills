import { useState } from 'react'
import { monthName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'

const monthShortFmt = new Intl.DateTimeFormat('fr-CA', { month: 'short' })

/** "juin" / "juil" rather than a 3-letter cut that makes both "jui". */
function shortMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number)
  return monthShortFmt.format(new Date(y, m - 1, 1)).replace('.', '')
}

const TOOLTIP_HEADROOM = 1.3

/**
 * One series, one hue: monthly totals as columns. The selected months are full strength,
 * the rest a lighter step of the same hue. Hover shows the exact value; click selects.
 */
export default function MonthlyColumns({
  data,
  selected,
  onSelect,
}: {
  data: { month: string; value: number }[]
  /** Months shown full strength. */
  selected: string[]
  onSelect: (month: string) => void
}) {
  const [hover, setHover] = useState<number | null>(null)
  const top = Math.max(...data.map((d) => d.value), 1) * TOOLTIP_HEADROOM
  const shown = hover ?? data.findLastIndex((d) => selected.includes(d.month))

  return (
    <div className="relative">
      <span className="absolute inset-x-0 bottom-6 border-t border-border" />
      <div className="relative flex h-52 items-stretch">
        {data.map((d, i) => {
          const on = selected.includes(d.month)

          return (
            <button
              key={d.month}
              type="button"
              onClick={() => onSelect(d.month)}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              aria-label={`${monthName(d.month)} : ${formatMoney(d.value)}`}
              aria-pressed={on}
              className="group relative flex flex-1 flex-col items-center justify-end px-[2px] pb-6 outline-none"
            >
              {i === shown && (
                <span
                  className={cn(
                    'pointer-events-none absolute z-10 flex -translate-y-2 flex-col items-center rounded-lg bg-foreground px-2.5 py-1.5 text-xs whitespace-nowrap text-background shadow-lg',
                    // Keep the tooltip inside the card at both ends.
                    i < 2 && 'left-0',
                    i >= data.length - 2 && 'right-0',
                  )}
                  style={{
                    bottom: `calc(${(d.value / top) * 100}% * (208 - 24) / 208 + 24px)`,
                  }}
                >
                  <span className="capitalize opacity-80">{monthName(d.month)}</span>
                  <strong>{formatMoney(d.value)}</strong>
                </span>
              )}
              <span
                className={cn(
                  'w-full max-w-8 rounded-t-md transition-colors',
                  on ? 'bg-primary' : 'bg-primary/30 group-hover:bg-primary/50',
                  d.value === 0 && 'bg-transparent',
                )}
                style={{ height: `${(d.value / top) * 100}%` }}
              />
              <span
                className={cn(
                  'absolute bottom-0 text-[11px] capitalize',
                  on ? 'font-bold text-foreground' : 'text-muted-foreground',
                )}
              >
                {shortMonth(d.month)}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
