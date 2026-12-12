import { ArrowRight, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import IconTile from '@/components/IconTile'
import { Money } from '@/components/Page'
import { AvatarStack } from '@/components/UserAvatar'
import { buttonVariants } from '@/components/ui/button'
import { groupTint } from '@/lib/categories'
import { relativeDay } from '@/lib/dates'
import { membersLabel } from '@/lib/names'
import type { groupSummary } from '@/lib/stats'
import { cn } from '@/lib/utils'
import type { Group } from '@/types'

type Props = {
  group: Group
  summary: ReturnType<typeof groupSummary>
  /** Position in the user's list: picks the tile's tint. */
  index: number
  /** Line under the name. Defaults to "N membres · last expense's day". */
  detail?: string
}

/** A group as a card: tile and members, name, then your balance. The whole card opens the group. */
export default function GroupCard({ group, summary, index, detail }: Props) {
  const bal = summary.balance
  const members = membersLabel(group)
  const line = detail ?? (summary.latest ? `${members} · ${relativeDay(summary.latest.date)}` : members)

  return (
    <Link
      to={`/g/${group.id}`}
      className="group/card flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-5 transition-colors hover:border-primary/30"
    >
      <div className="flex items-start justify-between gap-3">
        <IconTile icon={Users} tint={groupTint(index)} />
        <AvatarStack
          people={group.memberIds.map((id) => ({ id, name: group.members[id]?.name }))}
          max={3}
          className="size-6 text-[10px]"
        />
      </div>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-lg font-bold">{group.name}</span>
        <span className="truncate text-xs text-muted-foreground">{line}</span>
      </span>
      <div className="flex items-end justify-between gap-3 border-t border-border/70 pt-4">
        <span className="flex flex-col">
          <span className="text-[11px] text-muted-foreground">
            {bal > 0.005 ? 'On te doit' : bal < -0.005 ? 'Tu dois' : 'Tout est réglé'}
          </span>
          <Money value={bal} currency={group.currency} className="text-lg font-bold" />
        </span>
        <span
          className={cn(
            buttonVariants({ variant: 'outline', size: 'pill' }),
            'bg-card group-hover/card:border-primary/40 group-hover/card:text-primary',
          )}
        >
          Ouvrir <ArrowRight className="size-3.5" />
        </span>
      </div>
    </Link>
  )
}
