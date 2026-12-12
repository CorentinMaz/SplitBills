import { sendPasswordResetEmail, signOut, updateProfile } from 'firebase/auth'
import { doc, updateDoc } from 'firebase/firestore'
import { BadgeCheck, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { displayName, useUser } from '@/auth'
import { Money, Page, Panel } from '@/components/Page'
import UserAvatar from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useAllEntries } from '@/data/entries'
import { useGroups } from '@/data/groups'
import { usePush, type PushStatus } from '@/data/push'
import { auth, db } from '@/firebase'
import { reportError } from '@/lib/errors'
import { formatMoney, today } from '@/lib/money'
import { groupSummary, myShareOf } from '@/lib/stats'
import { setTheme, useIsDark } from '@/lib/theme'

const PUSH_HINTS: Record<PushStatus, string> = {
  loading: '…',
  on: "Quand quelqu'un ajoute une dépense dans tes groupes.",
  off: "Quand quelqu'un ajoute une dépense dans tes groupes.",
  denied: 'Bloquées par le navigateur : autorise-les dans les réglages du site.',
  'needs-install': "Ajoute d'abord l'app à l'écran d'accueil (Partager → Sur l'écran d'accueil).",
  unsupported: 'Pas disponibles sur ce navigateur.',
}

const sinceFmt = new Intl.DateTimeFormat('fr-CA', { month: 'long', year: 'numeric' })

export default function Profile() {
  const user = useUser()
  const groups = useGroups(user.uid)
  const byGroup = useAllEntries(groups)
  const dark = useIsDark()
  const push = usePush(user.uid)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(displayName(user))
  const [shownName, setShownName] = useState(displayName(user))

  const month = today().slice(0, 7)
  let myMonth = 0
  let received = 0
  for (const g of groups ?? []) {
    for (const e of byGroup?.[g.id] ?? []) {
      if (e.kind === 'expense' && e.date.startsWith(month)) myMonth += myShareOf(e, user.uid)
      if (e.kind === 'payment' && e.to === user.uid && e.date.startsWith(month)) received += e.amount
    }
  }
  const viaGoogle = user.providerData.some((p) => p.providerId === 'google.com')
  const since = user.metadata.creationTime ? sinceFmt.format(new Date(user.metadata.creationTime)) : '—'

  async function saveName() {
    const next = name.trim()
    if (!next) return
    try {
      await updateProfile(user, { displayName: next })
      await updateDoc(doc(db, 'users', user.uid), { name: next })
      // Keep the name shown to other members in sync.
      await Promise.all(
        (groups ?? []).map((g) => updateDoc(doc(db, 'groups', g.id), { [`members.${user.uid}.name`]: next })),
      )
      setShownName(next)
      setEditing(false)
      toast.success('Nom mis à jour')
    } catch (e) {
      reportError(e)
    }
  }

  async function resetPassword() {
    if (!user.email) return
    try {
      await sendPasswordResetEmail(auth, user.email)
      toast.success('Courriel envoyé', { description: `Vérifie ta boîte ${user.email}.` })
    } catch (e) {
      reportError(e)
    }
  }

  return (
    <Page>
      <h1 className="pt-6 text-2xl font-extrabold tracking-tight md:pt-0 md:text-3xl">Profil & paramètres</h1>

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-5">
          <Panel className="items-center text-center">
            <UserAvatar id={user.uid} name={shownName} className="size-16 text-2xl" />
            <div className="flex flex-col items-center gap-0.5">
              {editing ? (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    saveName()
                  }}
                >
                  <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-9 rounded-full" />
                  <Button size="pill" className="h-9">
                    OK
                  </Button>
                </form>
              ) : (
                <h2 className="text-xl font-bold">{shownName}</h2>
              )}
              <span className="text-sm text-muted-foreground">{user.email}</span>
            </div>
            <dl className="grid w-full grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 border-t border-border/70 pt-4 text-left text-sm">
              <dt className="text-muted-foreground">Membre depuis</dt>
              <dd className="text-right font-semibold first-letter:uppercase">{since}</dd>
              <dt className="text-muted-foreground">Groupes</dt>
              <dd className="text-right font-semibold">{groups?.length ?? '…'}</dd>
              <dt className="text-muted-foreground">Connexion</dt>
              <dd className="text-right font-semibold">
                {viaGoogle ? 'Google' : 'Courriel'}
                {(user.emailVerified || viaGoogle) && <BadgeCheck className="ml-1 inline size-4 text-primary" aria-label="Compte vérifié" />}
              </dd>
            </dl>
            <Button variant="secondary" className="h-10 w-full rounded-full" onClick={() => setEditing(true)}>
              Modifier mon nom
            </Button>
          </Panel>

          <Panel title="Activité ce mois-ci">
            <div className="flex items-end justify-between gap-3">
              <span className="flex flex-col">
                <strong className="text-2xl tracking-tight">{formatMoney(myMonth)}</strong>
                <span className="text-xs text-muted-foreground">Ta part</span>
              </span>
              <span className="flex flex-col items-end text-right">
                <strong className="text-2xl tracking-tight text-positive">{formatMoney(received)}</strong>
                <span className="text-xs text-muted-foreground">Remboursements reçus</span>
              </span>
            </div>
          </Panel>
        </div>

        <div className="flex flex-col gap-5">
          <Panel title="Préférences" className="gap-1">
            <ul className="divide-y divide-border/70">
              <li>
                <label className="flex cursor-pointer items-center gap-3 py-3">
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm font-semibold">Apparence sombre</span>
                    <span className="text-xs text-muted-foreground">Le mode clair est utilisé par défaut.</span>
                  </span>
                  <Switch checked={dark} onCheckedChange={(on) => setTheme(on ? 'dark' : 'light')} />
                </label>
              </li>
              <li>
                <label className="flex cursor-pointer items-center gap-3 pt-3">
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm font-semibold">Notifications</span>
                    <span className="text-xs text-muted-foreground">{PUSH_HINTS[push.status]}</span>
                  </span>
                  <Switch
                    checked={push.status === 'on'}
                    disabled={push.status !== 'on' && push.status !== 'off'}
                    onCheckedChange={(on) => (on ? push.enable() : push.disable())}
                  />
                </label>
              </li>
            </ul>
          </Panel>

          <Panel title="Mes groupes" className="gap-1">
            {(groups ?? []).length === 0 && <p className="pt-2 text-sm text-muted-foreground">Aucun groupe pour l'instant.</p>}
            <ul className="divide-y divide-border/70">
              {(groups ?? []).map((g) => (
                <li key={g.id}>
                  <Link to={`/g/${g.id}`} className="group flex items-center gap-3 py-3">
                    <span className="flex flex-1 flex-col">
                      <span className="text-sm font-semibold group-hover:text-primary">{g.name}</span>
                      <span className="text-xs text-muted-foreground">Ta part : {g.members[user.uid]?.share ?? 0} %</span>
                    </span>
                    {byGroup && (
                      <Money
                        value={groupSummary(g, byGroup[g.id] ?? [], user.uid).balance}
                        currency={g.currency}
                        className="text-sm font-bold"
                      />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Sécurité" className="gap-1">
            <ul className="divide-y divide-border/70">
              {!viaGoogle && (
                <li>
                  <button className="flex w-full items-center gap-3 py-3 text-left text-sm font-semibold hover:text-primary" onClick={resetPassword}>
                    <span className="flex-1">Changer mon mot de passe</span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </button>
                </li>
              )}
              <li>
                <button
                  className="flex w-full items-center gap-3 py-3 text-left text-sm font-semibold text-destructive hover:opacity-80"
                  onClick={() => signOut(auth)}
                >
                  <span className="flex-1">Se déconnecter</span>
                  <ChevronRight className="size-4" />
                </button>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </Page>
  )
}
