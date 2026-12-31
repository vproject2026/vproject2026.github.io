import { useEffect, useState } from 'react'
import { config, githubUrl, isPlaceholder } from '../config'
import { projects } from '../data/projects'
import { labs } from '../data/labs'
import { Ext, RepoLink, Section, Value } from '../components/ui'

type Activity = { day: string; count: number }[]
const DAYS = 30

/** Public events cover roughly the last 30 days and need no token. */
async function loadActivity(user: string): Promise<Activity> {
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/events/public?per_page=100`)
  if (!res.ok) throw new Error(String(res.status))
  const events: { created_at: string }[] = await res.json()
  return Array.from({ length: DAYS }, (_, i) => {
    const day = new Date(Date.now() - (DAYS - 1 - i) * 864e5).toISOString().slice(0, 10)
    return { day, count: events.filter((e) => e.created_at.startsWith(day)).length }
  })
}

function ActivityPanel() {
  const user = config.githubUsername
  const unset = isPlaceholder(user)
  const [state, setState] = useState<{ s: 'loading' | 'error' } | { s: 'ready'; data: Activity }>({ s: 'loading' })
  useEffect(() => {
    if (unset) return
    let live = true
    loadActivity(user).then((data) => live && setState({ s: 'ready', data }), () => live && setState({ s: 'error' }))
    return () => { live = false }
  }, [user, unset])

  const data = state.s === 'ready' ? state.data : null
  const max = Math.max(1, ...(data ?? []).map((d) => d.count))
  const total = (data ?? []).reduce((a, d) => a + d.count, 0)
  return (
    <div>
      <h3 className="text-lg font-medium">Public activity, last {DAYS} days</h3>
      <div className={`mt-4 flex ${data ? 'h-28' : 'h-8'} items-end gap-1 border-b border-line-strong`} role="img" aria-label={data ? `${total} public events in the last ${DAYS} days` : 'Activity is not available yet'}>
        {Array.from({ length: DAYS }, (_, i) => {
          const d = data?.[i]
          return <div key={i} title={d ? `${d.day}: ${d.count} ${d.count === 1 ? 'event' : 'events'}` : undefined} className={`flex-1 rounded-t-sm ${d?.count ? 'bg-accent' : 'bg-raised'}`} style={{ height: d?.count ? `${Math.max(8, (d.count / max) * 100)}%` : 4 }} />
        })}
      </div>
      <p className="mt-3 text-sm text-soft">
        {unset ? <>This chart loads from the public GitHub API after <Value>[githubUsername]</Value> is set. No sample data is shown.</>
          : state.s === 'loading' ? 'Loading public activity from GitHub.'
          : state.s === 'error' ? <>GitHub activity could not be loaded. See the <Ext href={githubUrl}>GitHub profile</Ext> instead.</>
          : <>{total === 100 ? 'At least 100' : total} public events. Private work is not included. <Ext href={githubUrl}>View the full contribution graph</Ext>.</>}
      </p>
    </div>
  )
}

export function GitHub() {
  return (
    <Section id="github" tint title="GitHub" intro={<>Featured repositories from <Value>{`github.com/${config.githubUsername}`}</Value>.</>}>
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {[{ t: 'Projects', r: projects.map((p) => ({ repo: p.repo, lang: p.stack[0] })) }, { t: 'Engineering labs', r: labs.map((l) => ({ repo: l.repo, lang: l.stack[0] })) }].map((g) => (
            <div key={g.t}>
              <h3 className="mb-2 text-lg font-medium">{g.t}</h3>
              <ul>
                {g.r.map((r) => (
                  <li key={r.repo} className="border-b border-line py-1.5 last:border-b-0">
                    <RepoLink repo={r.repo} />
                    <p className="mb-1 text-xs text-faint">{r.lang}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <ActivityPanel />
      </div>
    </Section>
  )
}
