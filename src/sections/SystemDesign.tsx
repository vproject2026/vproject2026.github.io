import { useState } from 'react'
import { topics } from '../data/system'
import { costNotes, subscriptions } from '../data/cost'
import { Diagram, Legend, StepList } from '../components/Diagram'
import { Code, Ext, Section, Tabs } from '../components/ui'

export function SystemDesign() {
  const [id, setId] = useState(topics[0].id)
  const t = topics.find((x) => x.id === id)!
  return (
    <Section id="system-design" title="System Design" intro="Reference designs behind the projects, from service boundaries to class-level interfaces and cloud networks.">
      <Tabs id="sd" label="System design topics" value={id} onChange={setId} items={topics.map((x) => ({ id: x.id, label: x.tab }))} />
      <div id="sd-panel" role="tabpanel" aria-labelledby={`sd-tab-${id}`} className="mt-6">
        <h3 className="text-xl font-medium">{t.title}</h3>
        <p className="mt-2 max-w-3xl text-soft">{t.intro}</p>
        <div className="mt-6 rounded-xl border border-line bg-bg p-4 sm:p-6">
          <Diagram key={t.id} spec={t.diagram} steps={t.steps} />
          <div className="mt-5"><Legend /></div>
        </div>
        <div className={`mt-7 grid gap-8 ${t.code || t.table ? 'lg:grid-cols-2' : ''}`}>
          <div className="max-w-3xl"><StepList steps={t.steps} /></div>
          {t.code && <Code {...t.code} />}
          {t.table && (
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Caching patterns">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <thead><tr className="border-b border-line-strong">{t.table.head.map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
                <tbody>{t.table.rows.map((r) => <tr key={r[0]} className="border-b border-line align-top text-soft">{r.map((c, i) => i ? <td key={i} className="py-3 pr-4">{c}</td> : <th key={i} scope="row" className="py-3 pr-4 font-normal text-ink">{c}</th>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <CostNotes />
    </Section>
  )
}

function CostNotes() {
  const [id, setId] = useState(costNotes[0].id)
  const c = costNotes.find((x) => x.id === id)!
  return (
    <div id="deployment" className="mt-16 border-t border-line pt-12 md:mt-20">
      <h3 className="text-xl font-medium">Deployment & Cost Notes</h3>
      <p className="mb-6 mt-2 max-w-3xl text-soft">This website is static and needs no server. The notes below apply only when a lab or project is deployed for a demo.</p>
      <Tabs id="cost" label="Deployment target" value={id} onChange={setId} items={costNotes.map((x) => ({ id: x.id, label: x.tab }))} />
      <div id="cost-panel" role="tabpanel" aria-labelledby={`cost-tab-${id}`} className="mt-5 grid gap-x-12 gap-y-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <p className="max-w-2xl">{c.intro}</p>
          <dl className="mt-3">
            {c.notes.map((n) => (
              <div key={n.label} className="grid gap-x-6 gap-y-1 border-b border-line py-4 text-sm last:border-b-0 sm:grid-cols-[8rem_1fr]">
                <dt className="font-medium">{n.label}</dt>
                <dd className="text-soft">{n.text}{n.source && <> See <Ext href={n.source.url}>{n.source.name}</Ext>.</>}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="min-w-0">
          <Code title="Teardown" code={c.teardown} />
          <p className="mt-3 text-sm text-faint">Prices and limits were checked on 31 December 2026 and vary by region. Confirm them before deploying.</p>
        </div>
      </div>
      <h4 className="mb-2 mt-12 font-medium">External services</h4>
      <p className="max-w-3xl text-sm text-soft">Only static hosting and a GitHub account are needed for the baseline site.</p>
      <ul className="mt-3">
        {subscriptions.map((s) => (
          <li key={s.item} className="grid gap-x-6 gap-y-0.5 border-b border-line py-3.5 text-sm last:border-b-0 md:grid-cols-[11rem_7rem_14rem_1fr]">
            <span className="font-medium">{s.item}</span>
            <span className={s.need === 'Required' ? 'text-accent' : s.need === 'Optional' ? 'text-ink' : 'text-faint'}>{s.need}</span>
            <span className="text-soft">{s.use}</span>
            <span className="text-soft">{s.note}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
