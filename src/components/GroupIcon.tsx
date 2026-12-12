import { Users } from 'lucide-react'
import { cn } from '@/lib/utils'

/** The group's big brand-gradient square, as in its header. */
export default function GroupIcon({ className }: { className?: string }) {
  return (
    <span className={cn('grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-md [&_svg]:size-6', className)}>
      <Users />
    </span>
  )
}
