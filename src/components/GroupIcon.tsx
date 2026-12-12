import { Users } from 'lucide-react'
import { TINTS } from '@/lib/categories'
import { cn } from '@/lib/utils'

/** Soft tints cycled across groups, for their icon tiles. */
const GROUP_TINTS = [TINTS.teal, TINTS.blue, TINTS.violet, TINTS.orange, TINTS.pink, TINTS.indigo]

export function groupTint(index: number) {
  return GROUP_TINTS[index % GROUP_TINTS.length]
}

/** Small tinted square with the group icon, as in the group lists. */
export function GroupTile({ index, className }: { index: number; className?: string }) {
  return (
    <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5', groupTint(index), className)}>
      <Users />
    </span>
  )
}

export default function GroupIcon({ className }: { className?: string }) {
  return (
    <span className={cn('grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-md', className)}>
      <Users className="size-6" />
    </span>
  )
}
