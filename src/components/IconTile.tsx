import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const SIZES = {
  md: 'size-10 rounded-xl [&_svg]:size-5',
  sm: 'size-9 rounded-xl [&_svg]:size-4',
  xs: 'size-7 rounded-lg [&_svg]:size-4',
}

/** Tinted square holding an icon: a category, a refund, a group. */
export default function IconTile({
  icon: Icon,
  tint,
  size = 'md',
  className,
}: {
  icon: LucideIcon
  tint: string
  size?: keyof typeof SIZES
  className?: string
}) {
  return (
    <span className={cn('grid shrink-0 place-items-center', SIZES[size], tint, className)}>
      <Icon />
    </span>
  )
}
