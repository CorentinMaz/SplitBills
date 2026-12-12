import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Page body: leaves room for the bottom pill on phones, wider on desktop. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main
      className={cn(
        'mx-auto flex w-full max-w-5xl flex-col gap-5 px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-32 md:max-w-none md:px-8 md:pt-8 md:pb-12 xl:px-10',
        className,
      )}
    >
      {children}
    </main>
  )
}

/** A white card of rows split by thin lines: expenses, people to settle with… */
export function RowList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul className={cn('divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card', className)}>
      {children}
    </ul>
  )
}

export function Loading() {
  return <div className="py-20 text-center text-muted-foreground">Chargement…</div>
}

/** White card for a page section, with an optional title and a line under it. */
export function Panel({
  title,
  hint,
  action,
  children,
  className,
}: {
  title?: ReactNode
  hint?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-5 md:p-6', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col">
            <h2 className="text-base font-bold">{title}</h2>
            {hint && <p className="text-xs text-muted-foreground first-letter:uppercase">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Desktop stat tile: label, big value, hint, round icon on the right. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tint,
  className,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon?: LucideIcon
  tint?: string
  className?: string
}) {
  return (
    <div className={cn('flex items-center justify-between gap-4 rounded-3xl border border-border/70 bg-card p-5', className)}>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="text-3xl font-extrabold tracking-tight">{value}</span>
        {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
      </div>
      {Icon && (
        <span className={cn('grid size-14 shrink-0 place-items-center rounded-full', tint)}>
          <Icon className="size-6" />
        </span>
      )}
    </div>
  )
}

export function Money({ value, currency, className }: { value: number; currency?: string; className?: string }) {
  const sign = value > 0.005 ? '+ ' : value < -0.005 ? '− ' : ''
  const tone = value > 0.005 ? 'text-positive' : value < -0.005 ? 'text-negative' : ''
  return (
    <span className={cn(tone, className)}>
      {sign}
      {new Intl.NumberFormat('fr-CA', { style: 'currency', currency: currency ?? 'CAD' }).format(Math.abs(value))}
    </span>
  )
}
