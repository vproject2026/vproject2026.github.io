import { Fragment, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Check, ChevronDown, Copy } from 'lucide-react'
import { config, isPlaceholder, repoUrl } from '../config'

/** Shows a value, with a dashed underline while it is still a placeholder. */
export function Value({ children }: { children: string }) {
  return isPlaceholder(children) ? (
    <span className="border-b border-dashed border-warn/70 text-warn" title="Placeholder: edit src/config.ts">{children}</span>
  ) : <>{children}</>
}

export function goTo(id: string) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  try { history.replaceState(null, '', `#${id}`) } catch { /* embedded previews can block history */ }
}

export function Jump({ to, className, children, onClick }: { to: string; className?: string; children: ReactNode; onClick?: () => void }) {
  return <a href={`#${to}`} className={className} onClick={(e) => { e.preventDefault(); onClick?.(); goTo(to) }}>{children}</a>
}

export function Ext({ href, children, className = 'link' }: { href: string; children: ReactNode; className?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
}

export function RepoLink({ repo, full = false }: { repo: string; full?: boolean }) {
  const open = isPlaceholder(config.githubUsername)
  return (
    <Ext href={repoUrl(repo)} className="group inline-flex min-h-11 max-w-full items-center gap-1.5 font-mono text-xs text-soft hover:text-ink">
      <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">
        {full ? 'github.com/' : ''}<span className={open ? 'border-b border-dashed border-warn/70 text-warn' : ''} title={open ? 'Placeholder: set githubUsername in src/config.ts' : undefined}>{config.githubUsername}</span>/<wbr />{repo.split('-').map((w, i) => <Fragment key={i}>{i > 0 && <>-<wbr /></>}{w}</Fragment>)}
      </span>
      <ArrowUpRight className="size-3.5 shrink-0 text-faint group-hover:text-ink" aria-hidden />
      <span className="sr-only">on GitHub</span>
    </Ext>
  )
}

export function Section({ id, title, intro, children, tint }: { id: string; title: string; intro?: ReactNode; children: ReactNode; tint?: boolean }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`section-y border-t border-line ${tint ? 'bg-panel/60' : ''}`}>
      <div className="wrap-page">
        <header className="mb-8 max-w-2xl md:mb-10">
          <h2 id={`${id}-title`} className="text-title font-semibold leading-tight tracking-tight">{title}</h2>
          {intro && <p className="mt-3 text-soft">{intro}</p>}
        </header>
        {children}
      </div>
    </section>
  )
}

export function Tabs<T extends string>({ items, value, onChange, label, id }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; id: string }) {
  const move = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const n = items[(i + d + items.length) % items.length]
    onChange(n.id)
    document.getElementById(`${id}-tab-${n.id}`)?.focus()
  }
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((t, i) => (
        <button key={t.id} id={`${id}-tab-${t.id}`} role="tab" type="button" aria-selected={value === t.id} aria-controls={`${id}-panel`} tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)} onKeyDown={(e) => move(e, i)}
          className={`min-h-11 rounded-md border px-3.5 text-sm transition-colors ${value === t.id ? 'border-line-strong bg-raised text-ink' : 'border-transparent text-soft hover:bg-raised/70 hover:text-ink'}`}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Disclosure({ label, openLabel, children, id }: { label: string; openLabel: string; children: ReactNode; id: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 text-sm font-medium transition-colors hover:bg-raised">
        {open ? openLabel : label}
        <ChevronDown className={`size-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} className="w-full basis-full overflow-hidden" initial={{ height: 0, opacity: 0.4 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export function Code({ title, code }: { title: string; code: string }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 text-sm font-medium">{title}</figcaption>
      <pre tabIndex={0} aria-label={title} className="overflow-x-auto rounded-md border border-line bg-bg p-4 font-mono text-xs leading-relaxed text-soft"><code>{code}</code></pre>
    </figure>
  )
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'fail'>('idle')
  const copy = async () => {
    let ok = false
    try { await navigator.clipboard.writeText(text); ok = true } catch {
      const t = document.createElement('textarea')
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'
      document.body.appendChild(t); t.select()
      try { ok = document.execCommand('copy') } catch { ok = false }
      t.remove()
    }
    setState(ok ? 'done' : 'fail')
    setTimeout(() => setState('idle'), 2200)
  }
  return (
    <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-soft hover:text-ink">
      {state === 'done' ? <Check className="size-4 text-accent" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">{state === 'done' ? 'Copied' : state === 'fail' ? 'Copy was blocked by the browser' : label}</span>
    </button>
  )
}
