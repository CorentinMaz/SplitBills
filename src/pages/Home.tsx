import { Plus, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { displayName, useUser } from '@/auth'
import Donut from '@/components/Donut'
import ExpenseRow from '@/components/ExpenseRow'
import GroupCard from '@/components/GroupCard'
import MonthPicker from '@/components/MonthPicker'
import { Loading, Money, Page, RowList } from '@/components/Page'
import UserAvatar from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { useAllEntries } from '@/data/entries'
import { useGroups } from '@/data/groups'
import { categoryOf } from '@/lib/categories'
import { monthName } from '@/lib/dates'
import { formatMoney, round2, today } from '@/lib/money'
import { nameIn } from '@/lib/names'
import { recordTransfers, remind } from '@/lib/settle'
import { byCategory, groupSummary, personBalances, type PersonBalance } from '@/lib/stats'
import { cn } from '@/lib/utils'
import type { Entry, Expense, Group } from '@/types'

type Recent = { entry: Entry; group: Group }[]
type Picker = { month: string; setMonth: (m: string) => void; earliest: string; isCurrent: boolean }

export default function Home() {
  const user = useUser()
  const groups = useGroups(user.uid)
  const byGroup = useAllEntries(groups)
  const [filter, setFilter] = useState<string | null>(null)
  const [month, setMonth] = useState(today().slice(0, 7))

  if (!groups || (groups.length > 0 && !byGroup)) {
    return <Loading />
  }

  const data = byGroup ?? {}
  const isCurrent = month === today().slice(0, 7)
  const earliest = groups
    .flatMap((g) => (data[g.id] ?? []).map((e) => e.date.slice(0, 7)))
    .reduce((min, m) => (m < min ? m : min), today().slice(0, 7))
  const shown = groups.filter((g) => !filter || g.id === filter)
  const summaries = Object.fromEntries(groups.map((g) => [g.id, groupSummary(g, data[g.id] ?? [], user.uid)]))
  const balanceOf = (gs: Group[]) => round2(gs.reduce((s, g) => s + summaries[g.id].balance, 0))
  const recent = (gs: Group[], n: number) =>
    gs
      .flatMap((g) => (data[g.id] ?? []).map((entry) => ({ entry, group: g })))
      .filter(({ entry }) => isCurrent || entry.date.startsWith(month))
      .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.entry.createdAt - a.entry.createdAt)
      .slice(0, n)
  const picker = { month, setMonth, earliest, isCurrent }

  return (
    <>
      <MobileHome
        groups={groups}
        filter={filter}
        setFilter={setFilter}
        balance={balanceOf(shown)}
        people={personBalances(shown, data, user.uid)}
        recent={recent(shown, 6)}
        picker={picker}
      />
      <DesktopHome
        groups={groups}
        summaries={summaries}
        balance={balanceOf(groups)}
        people={personBalances(groups, data, user.uid)}
        monthExpenses={groups.flatMap((g) =>
          (data[g.id] ?? []).filter((e): e is Expense => e.kind === 'expense' && e.date.startsWith(month)),
        )}
        recent={recent(groups, 5)}
        picker={picker}
      />
    </>
  )
}

function historyLink(p: Picker) {
  return p.isCurrent ? '/history' : `/history?month=${p.month}`
}

/** What you're owed and what you owe, from everyone's balance with you. */
function owing(people: PersonBalance[]) {
  const owedBy = people.filter((p) => p.amount > 0)
  const owedTo = people.filter((p) => p.amount < 0)

  return {
    owedBy,
    owedTo,
    owed: round2(owedBy.reduce((s, p) => s + p.amount, 0)),
    owe: round2(-owedTo.reduce((s, p) => s + p.amount, 0)),
  }
}

/** Records that you paid back everyone in `list`, once confirmed. */
function settle(list: PersonBalance[], me: string, text: string) {
  const ok = confirm(text)

  if (ok) {
    recordTransfers(
      list.flatMap((p) => p.transfers.filter((t) => t.from === me)),
      me,
    )
  }
}

const softPill = 'h-8 rounded-full bg-secondary px-3.5 text-xs font-semibold text-secondary-foreground hover:bg-secondary/70'
const solidPill = 'h-8 rounded-full px-3.5 text-xs font-semibold'

function SectionTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-1">
      <h2 className="text-sm font-bold md:text-base">{title}</h2>
      {children}
    </div>
  )
}

function SeeAll({ to }: { to: string }) {
  return (
    <Link to={to} className="text-xs font-semibold text-primary hover:opacity-80">
      Voir tout
    </Link>
  )
}

/** One person you owe or who owes you, with the matching button. */
function PersonRow({ person: p, me }: { person: PersonBalance; me: string }) {
  return (
    <li className="flex items-center gap-3 p-3.5">
      <UserAvatar id={p.uid} name={p.name} className="size-9 text-xs" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{p.name}</span>
        <span className={cn('text-xs font-medium', p.amount > 0 ? 'text-positive' : 'text-negative')}>
          {p.amount > 0 ? 'Te doit' : 'Tu dois'} {formatMoney(Math.abs(p.amount))}
        </span>
      </span>
      {p.amount > 0 ? (
        <Button className={softPill} onClick={() => remind(p.name, p.amount)}>
          Relancer
        </Button>
      ) : (
        <Button
          className={solidPill}
          onClick={() => settle([p], me, `Enregistrer que tu as remboursé ${formatMoney(-p.amount)} à ${p.name}?`)}
        >
          Régler
        </Button>
      )}
    </li>
  )
}

function RecentList({ groups, recent, showGroup }: { groups: Group[]; recent: Recent; showGroup: boolean }) {
  const user = useUser()

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center text-muted-foreground">
        <Users className="size-10 text-primary" />
        <p>Crée un premier groupe pour commencer à partager tes dépenses.</p>
        <Button asChild className="rounded-full">
          <Link to="/groups">Créer un groupe</Link>
        </Button>
      </div>
    )
  }

  if (recent.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Aucune dépense pour l'instant.</p>
  }

  return (
    <RowList>
      {recent.map(({ entry, group }) => (
        <ExpenseRow
          key={entry.id}
          entry={entry}
          groupId={group.id}
          me={user.uid}
          nameOf={nameIn(group, user.uid)}
          currency={group.currency}
          groupName={showGroup ? group.name : undefined}
        />
      ))}
    </RowList>
  )
}

function MobileHome({
  groups,
  filter,
  setFilter,
  balance,
  people,
  recent,
  picker,
}: {
  groups: Group[]
  filter: string | null
  setFilter: (id: string | null) => void
  balance: number
  people: PersonBalance[]
  recent: Recent
  picker: Picker
}) {
  const user = useUser()
  const { owedBy, owedTo, owed, owe } = owing(people)

  return (
    <Page className="gap-6 md:hidden">
      <header className="flex items-center justify-between gap-3 pt-3">
        <span className="flex items-center gap-3">
          <Link to="/profile">
            <UserAvatar id={user.uid} name={displayName(user)} className="size-9 text-sm" />
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight">Aperçu</h1>
        </span>
        <MonthPicker value={picker.month} onChange={picker.setMonth} earliest={picker.earliest} compact />
      </header>

      <section className="bg-hero rounded-3xl p-5 text-white shadow-lg shadow-teal-900/10">
        <span className="text-xs font-medium text-teal-100/90">Solde net global</span>
        <div className="mt-1 mb-4 text-3xl font-extrabold tracking-tight [&_span]:text-white">
          <Money value={balance} />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-3.5">
          <div className="flex items-center gap-4">
            <span className="flex flex-col">
              <span className="text-[11px] text-teal-100/80">On te doit</span>
              <span className="text-xs font-bold">{formatMoney(owed)}</span>
            </span>
            <span className="h-6 w-px bg-white/20" />
            <span className="flex flex-col">
              <span className="text-[11px] text-teal-100/80">Tu dois</span>
              <span className="text-xs font-bold text-amber-200">{formatMoney(owe)}</span>
            </span>
          </div>
          {owe > 0 ? (
            <Button
              className="h-8 rounded-full bg-white px-3.5 text-xs font-bold text-teal-800 hover:bg-teal-50"
              onClick={() => settle(owedTo, user.uid, `Enregistrer le remboursement de ${formatMoney(owe)}?`)}
            >
              Tout régler
            </Button>
          ) : (
            owed > 0 && (
              <Button
                className="h-8 rounded-full bg-white px-3.5 text-xs font-bold text-teal-800 hover:bg-teal-50"
                onClick={() => remind(owedBy.map((p) => p.name).join(', '), owed)}
              >
                Relancer
              </Button>
            )
          )}
        </div>
      </section>

      {groups.length > 1 && (
        <div className="no-scrollbar -mx-5 -my-1 flex gap-2 overflow-x-auto px-5">
          {[{ id: null, name: 'Tous' }, ...groups].map((g) => (
            <button
              key={g.id ?? 'all'}
              type="button"
              onClick={() => setFilter(g.id)}
              className={cn(
                'shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
                filter === g.id
                  ? 'border-primary bg-primary font-semibold text-primary-foreground'
                  : 'bg-card text-muted-foreground hover:bg-muted',
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      )}

      {people.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle title="À régler">
            <span className="text-xs font-medium text-muted-foreground">
              {people.length} personne{people.length > 1 ? 's' : ''}
            </span>
          </SectionTitle>
          <RowList>
            {people.map((p) => (
              <PersonRow key={p.uid} person={p} me={user.uid} />
            ))}
          </RowList>
        </section>
      )}

      <section className="flex flex-col gap-2.5">
        <SectionTitle title={picker.isCurrent ? 'Dépenses récentes' : `Dépenses de ${monthName(picker.month, false)}`}>
          <SeeAll to={historyLink(picker)} />
        </SectionTitle>
        <RecentList groups={groups} recent={recent} showGroup={false} />
      </section>
    </Page>
  )
}

type Summary = ReturnType<typeof groupSummary>

function DesktopHome({
  groups,
  summaries,
  balance,
  people,
  monthExpenses,
  recent,
  picker,
}: {
  groups: Group[]
  summaries: Record<string, Summary>
  balance: number
  people: PersonBalance[]
  monthExpenses: Expense[]
  recent: Recent
  picker: Picker
}) {
  const user = useUser()
  const { owedBy, owedTo, owed, owe } = owing(people)
  const categories = byCategory(monthExpenses)
  const monthTotal = categories.reduce((s, c) => s + c.amount, 0)
  const firstName = displayName(user).split(' ')[0]
  const card = 'rounded-3xl border border-border/70 bg-card p-6'

  return (
    <Page className="hidden gap-6 md:flex">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-[28px] font-bold tracking-tight">Bonjour, {firstName}</h1>
        <MonthPicker value={picker.month} onChange={picker.setMonth} earliest={picker.earliest} />
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="bg-hero flex flex-col justify-between gap-2 rounded-3xl p-6 text-white">
          <span className="text-sm text-teal-100/90">Solde net global</span>
          <span className="text-[34px] font-bold tracking-tight [&_span]:text-white">
            <Money value={balance} />
          </span>
          <span className="text-sm text-teal-100/90">
            {balance > 0.005 ? 'Créditeur' : balance < -0.005 ? 'Débiteur' : 'Quitte'} sur {groups.length} groupe
            {groups.length > 1 ? 's' : ''}
          </span>
        </div>
        <div className={cn(card, 'flex flex-col justify-between gap-4')}>
          <span className="text-sm text-muted-foreground">On te doit</span>
          <span className="flex items-end justify-between gap-3">
            <span className="text-[34px] leading-none font-bold tracking-tight text-positive">{formatMoney(owed)}</span>
            {owed > 0 && (
              <Button className={softPill} onClick={() => remind(owedBy.map((p) => p.name).join(', '), owed)}>
                Relancer
              </Button>
            )}
          </span>
        </div>
        <div className={cn(card, 'flex flex-col justify-between gap-4')}>
          <span className="text-sm text-muted-foreground">Tu dois</span>
          <span className="flex items-end justify-between gap-3">
            <span className="text-[34px] leading-none font-bold tracking-tight text-negative">{formatMoney(owe)}</span>
            {owe > 0 && (
              <Button
                className={solidPill}
                onClick={() => settle(owedTo, user.uid, `Enregistrer le remboursement de ${formatMoney(owe)}?`)}
              >
                Régler
              </Button>
            )}
          </span>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="flex flex-col gap-3">
            <SectionTitle title="Groupes actifs">
              <Button asChild variant="outline" className="h-8 rounded-full bg-card px-3.5 text-xs font-semibold text-primary">
                <Link to="/groups">
                  <Plus /> Nouveau groupe
                </Link>
              </Button>
            </SectionTitle>
            {groups.length === 0 ? (
              <RecentList groups={groups} recent={[]} showGroup={false} />
            ) : (
              <div className="grid grid-cols-2 gap-4 2xl:grid-cols-3">
                {groups.slice(0, 6).map((g) => (
                  <GroupCard key={g.id} group={g} index={groups.indexOf(g)} summary={summaries[g.id]} />
                ))}
              </div>
            )}
          </section>

          {groups.length > 0 && (
            <section className="flex flex-col gap-3">
              <SectionTitle title={picker.isCurrent ? 'Dernières dépenses' : `Dépenses de ${monthName(picker.month, false)}`}>
                <SeeAll to={historyLink(picker)} />
              </SectionTitle>
              <RecentList groups={groups} recent={recent} showGroup={groups.length > 1} />
            </section>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <section className={cn(card, 'flex flex-col gap-3')}>
            <h2 className="text-base font-bold">À régler</h2>
            {people.length === 0 ? (
              <p className="text-sm text-muted-foreground">Personne ne doit rien à personne 🎉</p>
            ) : (
              <ul className="-mx-3.5 -mb-3.5 divide-y divide-border/70">
                {people.map((p) => (
                  <PersonRow key={p.uid} person={p} me={user.uid} />
                ))}
              </ul>
            )}
          </section>

          <section className={cn(card, 'flex flex-col gap-4')}>
            <h2 className="flex items-baseline justify-between gap-3 text-base font-bold">
              Dépenses du mois
              <span>{formatMoney(monthTotal)}</span>
            </h2>
            <div className="flex justify-center py-2">
              <Donut slices={categories.map((c) => ({ value: c.amount, color: categoryOf(c.id).color }))}>
                <span className="flex flex-col">
                  <span className="text-xs text-muted-foreground first-letter:uppercase">{monthName(picker.month, false)}</span>
                  <span className="text-lg font-bold">{formatMoney(monthTotal)}</span>
                </span>
              </Donut>
            </div>
            <ul className="flex flex-col gap-2">
              {categories.length === 0 && <li className="text-sm text-muted-foreground">Aucune dépense ce mois-là.</li>}
              {categories.map((c) => {
                const cat = categoryOf(c.id)

                return (
                  <li key={c.id} className="flex items-center gap-2.5 text-sm">
                    <span className="size-2.5 rounded-full" style={{ background: cat.color }} />
                    <span className="flex-1">{cat.label}</span>
                    <span className="font-semibold">{Math.round((c.amount / monthTotal) * 100)} %</span>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </Page>
  )
}
