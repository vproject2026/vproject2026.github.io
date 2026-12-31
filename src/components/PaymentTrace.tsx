import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { heroDiagram, scenarios } from '../data/trace'
import { Diagram } from './Diagram'
import { Tabs } from './ui'

const tone = { ok: 'text-accent', warn: 'text-warn', fail: 'text-fail' }

export function PaymentTrace() {
  const [id, setId] = useState(scenarios[0].id)
  const sc = scenarios.find((s) => s.id === id)!
  // Starts complete, so the trace is readable before anyone presses anything.
  const [at, setAt] = useState(sc.steps.length)
  const timer = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => () => clearInterval(timer.current), [])

  const play = (next: string) => {
    const s = scenarios.find((x) => x.id === next)!
    clearInterval(timer.current)
    setId(next)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setAt(s.steps.length)
    setAt(1)
    let n = 1
    timer.current = setInterval(() => {
      n += 1
      setAt(n)
      if (n >= s.steps.length) clearInterval(timer.current)
    }, 750)
  }

  const shown = sc.steps.slice(0, at)
  const running = at < sc.steps.length
  const current = shown[shown.length - 1]
  const tones: Record<string, 'ok' | 'warn' | 'fail' | 'on'> = {}
  shown.forEach((s) => (tones[s.node] = s.state ?? 'on'))

  return (
    <div className="rounded-xl border border-line-strong bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3 sm:px-4">
        <Tabs id="trace" label="Payment scenario" value={id} onChange={play} items={scenarios.map((s) => ({ id: s.id, label: s.label }))} />
        <button type="button" onClick={() => play(id)} className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm text-soft hover:bg-raised hover:text-ink">
          <RotateCcw className="size-4" aria-hidden />Replay
        </button>
      </div>
      <div id="trace-panel" role="tabpanel" aria-labelledby={`trace-tab-${id}`} className="grid lg:grid-cols-[1fr_21rem]">
        <div className="flex min-w-0 items-center p-4 sm:p-6">
          <Diagram spec={heroDiagram} tones={tones} activeEdge={running ? current.edge : undefined} dim />
        </div>
        <div className="flex flex-col border-t border-line p-4 sm:p-6 lg:min-h-[23.5rem] lg:border-l lg:border-t-0">
          <ol className="space-y-1.5">
            {shown.map((s, i) => (
              <motion.li key={`${id}-${i}`} initial={running ? { opacity: 0.2, x: -4 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }} className="grid grid-cols-[1.25rem_1fr] font-mono text-xs">
                <span className="text-faint">{i + 1}</span>
                <span className={s.state ? tone[s.state] : 'text-soft'}>{s.text}</span>
              </motion.li>
            ))}
          </ol>
          <p className="mt-auto pt-5 text-sm" aria-live="polite">{running ? '' : sc.outcome}</p>
          <p className="mt-1 text-xs text-faint">Browser simulation. No backend is called.</p>
        </div>
      </div>
    </div>
  )
}
