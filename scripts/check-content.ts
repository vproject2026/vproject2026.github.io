import { projects } from '../src/data/projects'
import { labs } from '../src/data/labs'
import { topics } from '../src/data/system'
import { designOnly, skillGroups } from '../src/data/skills'
import { heroDiagram, scenarios } from '../src/data/trace'
import { layout } from '../src/components/layout'

let bad = 0
const fail = (m: string) => { bad++; console.error('FAIL', m) }
const specs = [heroDiagram, ...projects.map((p) => p.diagram), ...labs.map((l) => l.diagram), ...topics.map((t) => t.diagram)]
for (const s of specs) {
  const ids = new Set(s.nodes.map((n) => n.id))
  for (const e of s.edges) if (!ids.has(e.from) || !ids.has(e.to)) fail(`${s.title}: unknown node in ${e.from}->${e.to}`)
  for (const g of s.groups ?? []) g.nodes.forEach((n) => ids.has(n) || fail(`${s.title}: group node ${n}`))
  for (const w of [280, 330, 420, 620, 700, 760, 900, 1060])
    layout(s, w).paths.forEach((p, i) => p.clean || fail(`${s.title} @${w}: ${s.edges[i].from}->${s.edges[i].to} crosses a box`))
}
for (const x of [...projects, ...topics]) for (const st of x.steps) if (!x.diagram.nodes.some((n) => n.id === st.node)) fail(`step node ${st.node}`)
for (const sc of scenarios) for (const st of sc.steps) if (!heroDiagram.nodes.some((n) => n.id === st.node)) fail(`trace node ${st.node}`)
for (const g of skillGroups) for (const s of g.skills)
  if (!designOnly.includes(s) && ![...projects, ...labs].some((p) => p.stack.includes(s) || p.skills.includes(s))) fail(`skill without project: ${s}`)
console.log(`${specs.length} diagrams checked, ${bad} problems`)
process.exit(bad ? 1 : 0)
