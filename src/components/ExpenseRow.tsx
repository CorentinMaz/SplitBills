import { Banknote, Receipt, Repeat } from 'lucide-react'
import { useOpenExpense } from '@/components/ExpenseDialog'
import { Button } from '@/components/ui/button'
import { categoryOf, TINTS } from '@/lib/categories'
import { relativeDay } from '@/lib/dates'
import { formatMoney, round2 } from '@/lib/money'
import { myShareOf } from '@/lib/stats'
import { cn } from '@/lib/utils'
import type { Entry } from '@/types'

type Props = {
  entry: Entry
  groupId: string
  me: string
  nameOf: (uid: string) => string
  currency?: string
  groupName?: string
  onDeletePayment?: () => void
}

const rowClass = 'flex w-full items-center gap-3 p-3.5'
const tileClass = 'grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5'

/**
 * One line of a RowList. On the right: your share of the bill, or, when you paid it,
 * what the others owe you back. Below it, the bill's total.
 */
export default function ExpenseRow({ entry: e, groupId, me, nameOf, currency, groupName, onDeletePayment }: Props) {
  const openExpense = useOpenExpense()
  const money = (n: number) => formatMoney(n, currency)
  const where = groupName ? `${groupName} · ` : ''

  if (e.kind === 'payment') {
    return (
      <li className={rowClass}>
        <span className={cn(tileClass, TINTS.green)}>
          <Banknote />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">
            {nameOf(e.paidBy)} → {nameOf(e.to)}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {where}Remboursement · {relativeDay(e.date)}
          </span>
        </span>
        <span className="flex flex-col items-end">
          <strong className="text-sm whitespace-nowrap">{money(e.amount)}</strong>
          {onDeletePayment && (
            <Button variant="link" size="sm" className="h-auto p-0 text-[11px] text-destructive" onClick={onDeletePayment}>
              Annuler
            </Button>
          )}
        </span>
      </li>
    )
  }

  const cat = categoryOf(e.category)
  const paidByMe = e.paidBy === me
  const mine = myShareOf(e, me)
  const lent = round2(e.amount - mine)
  const owedBack = paidByMe && lent > 0.005

  return (
    <li>
      <button
        type="button"
        onClick={() => openExpense({ groupId, expense: e })}
        className={cn(rowClass, 'text-left transition-colors hover:bg-muted/50')}
      >
        <span className={cn(tileClass, cat.tint)}>
          <cat.icon />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            <span className="truncate">{e.title}</span>
            {e.hasReceipt && <Receipt className="size-3.5 shrink-0 text-muted-foreground" aria-label="Ticket joint" />}
            {e.recurringId && <Repeat className="size-3.5 shrink-0 text-muted-foreground" aria-label="Chaque mois" />}
          </span>
          <span className={cn('truncate text-xs', paidByMe ? 'font-medium text-positive' : 'text-muted-foreground')}>
            {where}Payé par {paidByMe ? 'toi' : nameOf(e.paidBy)} · {relativeDay(e.date)}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end text-right">
          <strong className={cn('text-sm whitespace-nowrap', owedBack && 'text-positive')}>
            {owedBack ? `+ ${money(lent)}` : money(mine)}
          </strong>
          <span className="text-[11px] whitespace-nowrap text-muted-foreground">sur {money(e.amount)}</span>
        </span>
      </button>
    </li>
  )
}
