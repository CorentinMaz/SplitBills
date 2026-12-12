import type { Group } from '../types'

export function nameIn(group: Group, me: string) {
  return (uid: string) => (uid === me ? 'Toi' : (group.members[uid]?.name ?? 'Ancien membre'))
}

/** "2 membres" */
export function membersLabel(group: Group) {
  const n = group.memberIds.length

  return `${n} membre${n > 1 ? 's' : ''}`
}
