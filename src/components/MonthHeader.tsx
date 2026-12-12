import { monthName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'

/** "Décembre 2026 … Total 2 924,70 $" above a month's list of expenses. */
export default function MonthHeader({ month, total, currency }: { month: string; total: number; currency?: string }) {
  return (
    <h2 className="flex items-baseline justify-between gap-3 px-1">
      <span className="text-sm font-bold first-letter:uppercase">{monthName(month)}</span>
      <span className="text-xs text-muted-foreground">
        Total <strong className="text-sm text-foreground">{formatMoney(total, currency)}</strong>
      </span>
    </h2>
  )
}
