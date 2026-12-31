import { useState } from 'react'
import { X } from 'lucide-react'
import { projects } from '../data/projects'
import { labs, readme } from '../data/labs'
import type { Category, Lab, Project } from '../data/types'
import { skillGroups } from '../data/skills'
import { Diagram, Legend, StepList } from '../components/Diagram'
import { Code, CopyButton, Disclosure, Jump, RepoLink, Section } from '../components/ui'
import { config } from '../config'

const uses = (p: { stack: string[]; skills: string[] }, skills: string[]) => skills.some((s) => p.stack.includes(s) || p.skills.includes(s))

/** A selection is one skill or a whole group. */
export type Selection = { label: string; skills: string[] } | null

export function Skills({ sel, setSel }: { sel: Selection; setSel: (s: Selection) => void }) {
  const found = sel ? { p: projects.filter((p) => uses(p, sel.skills)), l: labs.filter((p) => uses(p, sel.skills)) } : null
  const toggle = (label: string, skills: string[]) => setSel(sel?.label === label ? null : { label, skills })
  return (
    <Section id="skills" title="Skills" intro="Select a skill or a category to highlight the projects and labs that use it.">
      <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-2 lg:grid-cols-6">
        {skillGroups.map((g, i) => (
          <div key={g.name} className={`bg-bg p-5 sm:p-6 ${i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'} ${i === 4 ? 'md:col-span-2' : ''}`}>
            <h3>
              <button type="button" aria-pressed={sel?.label === g.name} onClick={() => toggle(g.name, g.skills)} className={`min-h-11 text-left text-lg font-medium underline-offset-4 hover:underline ${sel?.label === g.name ? 'text-accent' : ''}`}>{g.name}</button>
            </h3>
            <p className="text-sm text-faint">{g.note}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {g.skills.map((s) => {
                const on = sel?.label === s
                return (
                  <li key={s}>
                    <button type="button" aria-pressed={on} onClick={() => toggle(s, [s])}
                      className={`min-h-11 rounded-md border px-3 text-sm transition-colors sm:min-h-9 ${on ? 'border-accent bg-accent text-bg' : 'border-line text-soft hover:border-line-strong hover:text-ink'}`}>{s}</button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-5 min-h-12" aria-live="polite">
        {sel && found && (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-soft">
            <span><strong className="font-medium text-ink">{sel.label}</strong>{found.p.length + found.l.length === 0 ? ' appears in the system design and cost notes, not in a repository.' : <> is used in {found.p.length} {found.p.length === 1 ? 'project' : 'projects'} and {found.l.length} {found.l.length === 1 ? 'lab' : 'labs'}.</>}</span>
            {found.p.length + found.l.length === 0 && <Jump to="system-design" className="link inline-flex min-h-11 items-center">View system design</Jump>}
            {found.p.length > 0 && <Jump to="projects" className="link inline-flex min-h-11 items-center">View projects</Jump>}
            {found.l.length > 0 && <Jump to="labs" className="link inline-flex min-h-11 items-center">View labs</Jump>}
            <button type="button" onClick={() => setSel(null)} className="inline-flex min-h-11 items-center gap-1.5 hover:text-ink"><X className="size-4" aria-hidden />Clear</button>
          </p>
        )}
      </div>
    </Section>
  )
}

function Active({ sel, clear }: { sel: Selection; clear: () => void }) {
  if (!sel) return null
  return <button type="button" onClick={clear} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-accent/50 px-3 text-sm text-accent"><X className="size-4" aria-hidden />Highlighting {sel.label}</button>
}

const Tag = ({ s, sel }: { s: string; sel: Selection }) => <li className={sel?.skills.includes(s) ? 'text-accent' : ''}>{s}</li>
const Tags = ({ items, sel }: { items: string[]; sel: Selection }) => <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-faint">{items.map((s) => <Tag key={s} s={s} sel={sel} />)}</ul>

const catLabel: Record<Category, string> = { backend: 'Backend & Distributed Systems', cloud: 'Cloud', ai: 'Agentic AI' }
const filters = [{ id: 'all', label: 'All' }, ...Object.entries(catLabel).map(([id, label]) => ({ id, label }))] as { id: 'all' | Category; label: string }[]

function ProjectItem({ p, sel }: { p: Project; sel: Selection }) {
  const match = sel && uses(p, sel.skills)
  const extra = match ? p.skills.filter((s) => sel.skills.includes(s)) : []
  return (
    <article id={`project-${p.repo}`} data-match={match ? 'yes' : undefined} className={`border-t border-line py-8 transition-opacity duration-200 first:border-t-0 first:pt-0 md:py-10 ${sel && !match ? 'opacity-45 focus-within:opacity-100 hover:opacity-100' : ''}`}>
      <div className="grid gap-x-12 gap-y-4 md:grid-cols-[1fr_1.35fr]">
        <div>
          <h3 className="text-xl font-medium leading-snug tracking-tight">{p.name}</h3>
          <p className="mt-2 text-sm text-faint">{p.categories.map((c) => catLabel[c]).join(', ')}</p>
          <RepoLink repo={p.repo} />
        </div>
        <div>
          <p className="text-soft">{p.summary}</p>
          <div className="mt-4"><Tags items={p.stack} sel={sel} /></div>
          {extra.length > 0 && <p className="mt-2 text-xs text-accent">Also demonstrates {extra.join(', ')}</p>}
        </div>
        <div className="flex flex-wrap md:col-span-2">
          <Disclosure id={`${p.repo}-details`} label="Show architecture and design notes" openLabel="Hide architecture and design notes">
            <div className="pt-8">
              <div className="rounded-xl border border-line bg-bg p-4 sm:p-6">
                <h4 className="mb-5 text-sm font-medium">{p.diagram.title}</h4>
                <Diagram spec={p.diagram} steps={p.steps} />
                <div className="mt-5"><Legend /></div>
              </div>
              <div className="mt-8 grid gap-10 lg:grid-cols-2">
                <div><h4 className="mb-4 font-medium">How it works</h4><StepList steps={p.steps} /></div>
                <Code title={p.contract.title} code={p.contract.code} />
              </div>
              <h4 className="mb-1 mt-10 font-medium">Design decisions</h4>
              <dl>
                {p.decisions.map((d) => (
                  <div key={d.choice} className="grid gap-x-8 gap-y-1.5 border-b border-line py-4 text-sm last:border-b-0 md:grid-cols-3">
                    <dt className="font-medium">{d.choice}</dt>
                    <dd className="text-soft">{d.why}</dd>
                    <dd className="text-soft"><span className="text-faint">Trade-off: </span>{d.cost}</dd>
                  </div>
                ))}
              </dl>
              <h4 className="mb-1 mt-8 font-medium">When something fails</h4>
              <dl>
                {p.failures.map((f) => (
                  <div key={f.when} className="grid gap-x-8 gap-y-1.5 border-b border-line py-4 text-sm last:border-b-0 md:grid-cols-3">
                    <dt className="font-medium">{f.when}</dt>
                    <dd className="text-soft md:col-span-2">{f.then}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Disclosure>
        </div>
      </div>
    </article>
  )
}

export function Projects({ sel, setSel }: { sel: Selection; setSel: (s: Selection) => void }) {
  const [filter, setFilter] = useState<'all' | Category>('all')
  const list = projects.filter((p) => filter === 'all' || p.categories.includes(filter))
  return (
    <Section id="projects" title="Projects" intro="Each project includes an architecture diagram, the main trade-offs and its failure handling. No throughput or latency figures are given, because none have been measured.">
      <div className="mb-8 flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects">
        {filters.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
            className={`min-h-11 rounded-md border px-3.5 text-sm transition-colors ${filter === f.id ? 'border-ink bg-ink text-bg' : 'border-line text-soft hover:border-line-strong hover:text-ink'}`}>{f.label}</button>
        ))}
        <Active sel={sel} clear={() => setSel(null)} />
      </div>
      <div aria-live="polite" className="sr-only">{list.length} projects shown</div>
      <div>{list.map((p) => <ProjectItem key={p.repo} p={p} sel={sel} />)}</div>
    </Section>
  )
}

function LabItem({ l, sel, open, onOpen }: { l: Lab; sel: Selection; open: boolean; onOpen: () => void }) {
  const match = sel && uses(l, sel.skills)
  return (
    <article className={`flex flex-col bg-bg p-5 transition-opacity duration-200 sm:p-6 ${sel && !match ? '[&>*]:opacity-40' : ''}`}>
      <p className="text-xs text-faint">{l.area}</p>
      <h3 className="mt-1 text-lg font-medium leading-snug">{l.name}</h3>
      <p className="mt-2 text-sm text-soft">{l.oneLine}</p>
      <div className="mt-4"><Tags items={l.stack} sel={sel} /></div>
      <div className="mt-auto pt-4">
        <RepoLink repo={l.repo} />
        <button type="button" aria-expanded={open} aria-controls="lab-detail" onClick={onOpen}
          className={`mt-1 flex min-h-11 w-full items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors ${open ? 'border-ink bg-ink text-bg' : 'border-line-strong hover:bg-raised'}`}>
          {open ? 'Hide design and README' : 'Design and README'}
        </button>
      </div>
    </article>
  )
}

const fill = (s: string) => s.replaceAll('<username>', config.githubUsername)

export function Labs({ sel, setSel }: { sel: Selection; setSel: (s: Selection) => void }) {
  const [openRepo, setOpen] = useState<string | null>(null)
  const l = labs.find((x) => x.repo === openRepo)
  const toggle = (repo: string) => {
    const next = openRepo === repo ? null : repo
    setOpen(next)
    if (next) requestAnimationFrame(() => document.getElementById('lab-detail')?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
  }
  return (
    <Section id="labs" tint title="Engineering Labs" intro="Focused GitHub projects that each isolate one engineering problem. Each one runs from its README and has automated tests. The cloud labs are checked with mocked providers and have not been deployed.">
      {sel && <div className="mb-5"><Active sel={sel} clear={() => setSel(null)} /></div>}
      <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {labs.map((x) => <LabItem key={x.repo} l={x} sel={sel} open={openRepo === x.repo} onOpen={() => toggle(x.repo)} />)}
      </div>
      <div id="lab-detail" className="scroll-mt-20">
        {l && (
          <div className="mt-6 rounded-xl border border-line-strong bg-bg p-4 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-medium">{l.name}</h3>
                <RepoLink repo={l.repo} full />
              </div>
              <div className="flex items-center gap-1">
                <CopyButton text={fill(readme(l))} label="Copy README" />
                <button type="button" aria-label="Close lab details" title="Close" onClick={() => setOpen(null)} className="grid size-11 place-items-center rounded-md text-soft hover:bg-raised hover:text-ink"><X className="size-4" aria-hidden /></button>
              </div>
            </div>
            <p className="mt-3 max-w-3xl text-soft">{l.problem}</p>
            <p className="mt-3 text-sm text-soft"><span className="text-faint">Concepts: </span>{l.concepts.join(', ')}</p>
            <div className="my-8"><Diagram key={l.repo} spec={l.diagram} /><div className="mt-4"><Legend /></div></div>
            <div className="grid gap-7 lg:grid-cols-2">
              <Code title="Folder structure" code={l.tree} />
              <div className="grid min-w-0 content-start gap-7">
                <Code title="Setup" code={fill(l.setup)} />
                <Code title="Run" code={l.run} />
                <Code title="Expected output" code={l.expected} />
              </div>
            </div>
            <p className="mt-6 text-sm text-soft"><span className="text-faint">Cost: </span>{l.cost}</p>
          </div>
        )}
      </div>
    </Section>
  )
}
