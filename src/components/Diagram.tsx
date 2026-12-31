import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Bot, Box, Cloud, Database, ListOrdered, Monitor, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import type { DiagramSpec, Kind, Step } from '../data/types'
import { layout } from './layout'

const icons: Record<Kind, LucideIcon> = { client: Monitor, service: Box, store: Database, queue: ListOrdered, external: Cloud, agent: Bot, control: SlidersHorizontal }
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

type Tone = 'ok' | 'warn' | 'fail' | 'on'
type Props = {
  spec: DiagramSpec
  steps?: Step[]
  /** Node tones and one active edge, used by the payment trace. */
  tones?: Record<string, Tone>
  activeEdge?: [string, string]
  dim?: boolean
}

const toneClass: Record<Tone, string> = {
  on: 'border-ink/60 bg-raised',
  ok: 'border-accent bg-raised',
  warn: 'border-warn bg-raised',
  fail: 'border-fail bg-raised',
}

export function Diagram({ spec, steps, tones = {}, activeEdge, dim }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  useIso(() => {
    const el = ref.current!
    const read = () => setWidth(Math.floor(el.clientWidth))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const l = width > 0 ? layout(spec, width) : null
  const numbers: Record<string, number[]> = {}
  steps?.forEach((s, i) => (numbers[s.node] ??= []).push(i + 1))
  const label = `${spec.title}. ${spec.edges.map((e) => `${name(spec, e.from)} to ${name(spec, e.to)}`).join('; ')}.`

  return (
    <div ref={ref} role="img" aria-label={label} className="relative w-full" style={{ height: l?.height ?? 300 }}>
      {l && (
        <>
          {l.groups.map((g) => (
            <div key={g.label} className="absolute rounded-lg border border-dashed border-line-strong bg-white/[0.015]" style={{ left: g.x, top: g.y, width: g.w, height: g.h }} />
          ))}
          <svg width={l.width} height={l.height} className="absolute inset-0" aria-hidden>
            <defs>
              {(['idle', 'async', 'on'] as const).map((k) => (
                <marker key={k} id={`${uid}-${k}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M1 1 7 4 1 7" fill="none" strokeWidth="1.4" className={k === 'idle' ? 'stroke-soft' : k === 'async' ? 'stroke-accent' : 'stroke-ink'} />
                </marker>
              ))}
            </defs>
            {spec.edges.map((e, i) => {
              const on = activeEdge?.[0] === e.from && activeEdge?.[1] === e.to
              const m = `url(#${uid}-${on ? 'on' : e.async ? 'async' : 'idle'})`
              return (
                <path key={i} d={l.paths[i].d} fill="none" markerEnd={m} markerStart={e.both ? m : undefined} strokeDasharray={e.async ? '4 4' : undefined}
                  className={`transition-[stroke,opacity] duration-200 ${on ? 'stroke-ink' : e.async ? 'stroke-accent/70' : 'stroke-white/35'}`} strokeWidth={on ? 2 : 1.25} opacity={dim && !on ? 0.55 : 1} />
              )
            })}
          </svg>
          {l.groups.map((g) => (
            <span key={g.label} className="absolute whitespace-nowrap bg-bg px-1 text-xs leading-none text-faint" style={{ left: g.x + 8, top: g.y + 3 }}>{g.label}</span>
          ))}
          {spec.nodes.map((n) => {
            const b = l.boxes[n.id]
            const Icon = icons[n.kind]
            const tight = b.w < 132
            const t = tones[n.id]
            return (
              <div key={n.id} style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
                className={`absolute flex items-center gap-2 rounded-md border ${b.w < 125 ? 'px-1.5' : 'px-2.5'} transition-colors duration-200 ${n.kind === 'external' ? 'border-dashed' : ''} ${t ? toneClass[t] : 'border-line-strong bg-panel'} ${dim && !t ? 'text-soft' : ''}`}>
                {!tight && <Icon className={`size-4 shrink-0 ${n.kind === 'queue' || n.kind === 'agent' ? 'text-accent' : 'text-faint'}`} aria-hidden />}
                <span className="min-w-0 leading-tight">
                  <span className="block text-xs font-medium leading-[1.2]" style={{ overflowWrap: 'break-word', fontSize: b.w < 104 ? '0.75rem' : undefined }}>{n.label.replace(/([a-z])([A-Z])/g, '$1\u200b$2')}</span>
                  {n.sub && <span className="mt-0.5 block text-[0.75rem] leading-[1.15] text-faint" style={{ overflowWrap: 'break-word' }}>{n.sub.replace('.', '.\u200b')}</span>}
                </span>
                {numbers[n.id] && (
                  <span className="absolute -right-1.5 -top-2.5 rounded-full bg-ink px-1.5 font-mono text-[0.75rem] font-semibold leading-[1.35] text-bg">{numbers[n.id].join(', ')}</span>
                )}
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}

const name = (s: DiagramSpec, id: string) => s.nodes.find((n) => n.id === id)!.label

export function Legend() {
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-faint">
      <span className="inline-flex items-center gap-2"><svg width="26" height="6" aria-hidden><path d="M0 3h26" className="stroke-soft" strokeWidth="1.5" /></svg>Direct call</span>
      <span className="inline-flex items-center gap-2"><svg width="26" height="6" aria-hidden><path d="M0 3h26" className="stroke-accent" strokeWidth="1.5" strokeDasharray="4 4" /></svg>Asynchronous message</span>
      <span className="inline-flex items-center gap-2"><span className="inline-block h-3 w-5 rounded-sm border border-dashed border-line-strong" />External system</span>
    </p>
  )
}

export function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="grid grid-cols-[1.5rem_1fr] gap-2 text-sm text-soft">
          <span className="font-mono text-xs leading-[1.7] text-ink">{i + 1}</span>
          <span>{s.text}</span>
        </li>
      ))}
    </ol>
  )
}
