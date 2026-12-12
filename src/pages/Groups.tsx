import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useUser } from '@/auth'
import GroupCard from '@/components/GroupCard'
import { GroupTile } from '@/components/GroupIcon'
import { Loading, Money, Page, RowList, StatCard } from '@/components/Page'
import { AvatarStack } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAllEntries } from '@/data/entries'
import { createGroup, useGroups } from '@/data/groups'
import { relativeDay } from '@/lib/dates'
import { reportError } from '@/lib/errors'
import { formatMoney, round2 } from '@/lib/money'
import { recordTransfers, remind } from '@/lib/settle'
import { groupSummary } from '@/lib/stats'
import { cn } from '@/lib/utils'
import type { Group } from '@/types'

type Summary = ReturnType<typeof groupSummary>

export default function Groups() {
  const user = useUser()
  const groups = useGroups(user.uid)
  const byGroup = useAllEntries(groups)
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')

  async function create() {
    if (!name.trim()) return
    try {
      const id = await createGroup(user, name.trim())
      navigate(`/g/${id}/settings`)
    } catch (e) {
      reportError(e)
    }
  }

  const summaries: Record<string, Summary> = Object.fromEntries(
    (groups ?? []).map((g) => [g.id, groupSummary(g, byGroup?.[g.id] ?? [], user.uid)]),
  )
  const settled = (g: Group) => summaries[g.id].transfers.length === 0
  const owing = (groups ?? []).filter((g) => summaries[g.id].balance < -0.005)
  const net = round2((groups ?? []).reduce((s, g) => s + summaries[g.id].balance, 0))
  const owed = round2(-owing.reduce((s, g) => s + summaries[g.id].balance, 0))
  const shown = (groups ?? []).filter(
    (g) =>
      (tab === 'all' || (tab === 'open' ? !settled(g) : settled(g))) &&
      g.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  const createForm = creating && (
    <form
      className="flex gap-2 md:w-96"
      onSubmit={(e) => {
        e.preventDefault()
        create()
      }}
    >
      <Input
        autoFocus
        placeholder="Nom du groupe (ex. Appart)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-11 rounded-full px-4"
      />
      <Button className="h-11 rounded-full px-5">Créer</Button>
    </form>
  )
  const newButton = (label: string, className: string) => (
    <Button className={cn('rounded-full', className)} onClick={() => setCreating(!creating)}>
      <Plus /> {label}
    </Button>
  )

  return (
    <Page>
      {/* Phone header. */}
      <header className="flex items-center justify-between gap-3 pt-6 md:hidden">
        <span className="flex flex-col">
          <h1 className="text-2xl font-extrabold tracking-tight">Groupes</h1>
          {groups && groups.length > 0 && (
            <span className="text-xs font-medium text-muted-foreground">
              {groups.length} groupe{groups.length > 1 ? 's' : ''} actif{groups.length > 1 ? 's' : ''}
            </span>
          )}
        </span>
        {newButton('Nouveau', 'h-8 px-4 text-xs')}
      </header>

      <div className="hidden items-center justify-between gap-4 md:flex">
        <h1 className="text-3xl font-extrabold tracking-tight">Mes groupes</h1>
        {newButton('Nouveau groupe', 'h-10 px-5')}
      </div>
      {createForm}

      {groups === null || (groups.length > 0 && !byGroup) ? (
        <Loading />
      ) : groups.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Aucun groupe. Crée-en un, puis invite ta blonde ou tes colocs.</p>
      ) : (
        <>
          {/* Phone: one card, a row per group with its balance and the action it calls for. */}
          <RowList className="rounded-3xl md:hidden">
            {groups.map((g, i) => (
              <MobileRow key={g.id} group={g} index={i} summary={summaries[g.id]} me={user.uid} />
            ))}
          </RowList>

          {/* Desktop: three figures, filters, then a card per group. */}
          <div className="hidden gap-5 md:grid md:grid-cols-3">
            <StatCard
              label="Groupes"
              value={`${groups.length} actif${groups.length > 1 ? 's' : ''}`}
            />
            <StatCard label="Solde net global" value={<Money value={net} />} />
            <StatCard label="En attente" value={<span className="text-negative">{formatMoney(owed)}</span>} />
          </div>

          <div className="hidden items-center justify-between gap-3 md:flex">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="h-10 rounded-full">
                <TabsTrigger value="all" className="rounded-full px-4">
                  Tous
                </TabsTrigger>
                <TabsTrigger value="open" className="rounded-full px-4">
                  À régler
                </TabsTrigger>
                <TabsTrigger value="settled" className="rounded-full px-4">
                  Soldés
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative w-64">
              <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un groupe…"
                className="h-10 rounded-full bg-card pl-10"
              />
            </div>
          </div>

          <div className="hidden grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5 md:grid">
            {shown.map((g) => (
              <GroupCard
                key={g.id}
                group={g}
                index={groups.indexOf(g)}
                summary={summaries[g.id]}
                detail={`${g.memberIds.length} membre${g.memberIds.length > 1 ? 's' : ''} · Ta part ${g.members[user.uid]?.share ?? 0} %`}
              />
            ))}
            {shown.length === 0 && <p className="col-span-full py-8 text-center text-muted-foreground">Aucun groupe ne correspond.</p>}
          </div>
        </>
      )}
    </Page>
  )
}

function MobileRow({ group: g, index, summary, me }: { group: Group; index: number; summary: Summary; me: string }) {
  const bal = summary.balance
  const money = (n: number) => formatMoney(n, g.currency)
  const mine = summary.transfers.filter((t) => t.from === me)
  const theirs = summary.transfers.filter((t) => t.to === me)
  const members = `${g.memberIds.length} membre${g.memberIds.length > 1 ? 's' : ''}`

  return (
    <li className="flex flex-col gap-3 p-4">
      <Link to={`/g/${g.id}`} className="flex items-center gap-3">
        <GroupTile index={index} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[15px] font-bold">{g.name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {summary.latest ? `${members} · ${relativeDay(summary.latest.date)}` : members}
          </span>
        </span>
        <AvatarStack people={g.memberIds.map((id) => ({ id, name: g.members[id]?.name }))} max={2} className="size-6 text-[10px]" />
      </Link>
      <div className="flex items-center justify-between gap-3">
        <span className={cn('text-sm font-bold', bal > 0.005 ? 'text-positive' : bal < -0.005 ? 'text-negative' : 'text-muted-foreground')}>
          {bal > 0.005 ? `On te doit ${money(bal)}` : bal < -0.005 ? `Tu dois ${money(-bal)}` : 'Tout est réglé'}
        </span>
        {theirs.length > 0 && (
          <Button
            className="h-7 rounded-full bg-primary/10 px-3.5 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
            onClick={() => remind(g.name, bal)}
          >
            Relancer
          </Button>
        )}
        {mine.length > 0 && (
          <Button
            className="h-7 rounded-full bg-negative px-3.5 text-xs font-semibold text-white hover:bg-negative/90"
            onClick={() =>
              confirm(`Enregistrer le remboursement de ${money(-bal)}?`) &&
              recordTransfers(mine.map((t) => ({ ...t, groupId: g.id })), me)
            }
          >
            Régler
          </Button>
        )}
      </div>
    </li>
  )
}
