export type Kind = 'client' | 'service' | 'store' | 'queue' | 'external' | 'agent' | 'control'

/** layer = position along the flow, row = position across it (0 to 2, fractions allowed). */
export type DNode = { id: string; layer: number; row: number; label: string; sub?: string; kind: Kind }
export type DEdge = { from: string; to: string; async?: boolean; both?: boolean }
export type DGroup = { label: string; nodes: string[]; outer?: boolean }
export type DiagramSpec = { title: string; nodes: DNode[]; edges: DEdge[]; groups?: DGroup[] }
export type Step = { node: string; text: string }

export type Category = 'backend' | 'cloud' | 'ai'

export type Project = {
  repo: string
  name: string
  categories: Category[]
  summary: string
  stack: string[]
  /** Skill names this project demonstrates, in addition to `stack`. */
  skills: string[]
  diagram: DiagramSpec
  steps: Step[]
  decisions: { choice: string; why: string; cost: string }[]
  failures: { when: string; then: string }[]
  contract: { title: string; code: string }
}

export type Lab = {
  repo: string
  name: string
  area: 'Backend' | 'Cloud' | 'Agentic AI'
  oneLine: string
  problem: string
  stack: string[]
  skills: string[]
  concepts: string[]
  diagram: DiagramSpec
  tree: string
  setup: string
  run: string
  expected: string
  cost: string
}
