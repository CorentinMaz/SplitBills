import { Users } from 'lucide-react'
import { TINTS } from '@/lib/categories'
import { cn } from '@/lib/utils'

const GROUP_TINTS = [TINTS.teal, TINTS.blue, TINTS.violet, TINTS.orange, TINTS.pink, TINTS.indigo]

/** Square with the group icon: brand gradient by default, the group's soft tint when given its place in the list. */
export default function GroupIcon({ index, className }: { index?: number; className?: string }) {
  const tinted = index !== undefined

  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center',
        tinted
          ? cn('size-10 rounded-xl [&_svg]:size-5', GROUP_TINTS[index % GROUP_TINTS.length])
          : 'size-12 rounded-2xl bg-brand text-white shadow-md [&_svg]:size-6',
        className,
      )}
    >
      <Users />
    </span>
  )
}
