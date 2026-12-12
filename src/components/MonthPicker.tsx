import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { monthName, monthRange, shiftMonth } from '@/lib/dates'
import { today } from '@/lib/money'
import { cn } from '@/lib/utils'

const shortFmt = new Intl.DateTimeFormat('fr-CA', { month: 'short', year: 'numeric' })

/** "nov. 2026" */
function shortMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number)

  return shortFmt.format(new Date(y, m - 1, 1))
}

/** "‹ Octobre 2026 ›" pill: arrows step one month, the label opens the full list. Never goes past this month. */
export default function MonthPicker({
  value,
  onChange,
  earliest,
  compact = false,
  className,
}: {
  value: string
  onChange: (month: string) => void
  /** Oldest month with data, "YYYY-MM". */
  earliest: string
  /** Small pill with a short label ("nov. 2026"), for a page header on phones. */
  compact?: boolean
  className?: string
}) {
  const current = today().slice(0, 7)
  const months = monthRange(earliest < current ? earliest : current, current)
  const arrow = compact ? 'size-8 rounded-full [&_svg]:size-3.5' : 'size-10 rounded-full'

  return (
    <div className={cn('flex items-center rounded-full border bg-card', compact ? 'h-8' : 'h-10 shadow-soft', className)}>
      <Button
        variant="ghost"
        size="icon"
        className={arrow}
        aria-label="Mois précédent"
        disabled={value <= months.at(-1)!}
        onClick={() => onChange(shiftMonth(value, -1))}
      >
        <ChevronLeft />
      </Button>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          className={cn(
            'gap-2 border-0 bg-transparent font-semibold shadow-none first-letter:uppercase hover:text-primary focus-visible:ring-0 dark:bg-transparent [&>svg:last-child]:hidden',
            compact ? 'h-8 px-1 text-xs' : 'h-10 px-2',
          )}
        >
          {!compact && <CalendarDays className="size-4 text-primary" />}
          {compact ? <SelectValue>{shortMonth(value)}</SelectValue> : <SelectValue />}
        </SelectTrigger>
        <SelectContent align="center">
          {months.map((m) => (
            <SelectItem key={m} value={m}>
              <span className="first-letter:uppercase">{monthName(m)}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="ghost"
        size="icon"
        className={arrow}
        aria-label="Mois suivant"
        disabled={value >= current}
        onClick={() => onChange(shiftMonth(value, 1))}
      >
        <ChevronRight />
      </Button>
    </div>
  )
}
