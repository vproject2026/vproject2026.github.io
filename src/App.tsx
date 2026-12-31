import { useEffect, useState } from 'react'
import { ArrowDownToLine, Mail, Menu, X } from 'lucide-react'
import { config, githubUrl, isPlaceholder } from './config'
import { PaymentTrace } from './components/PaymentTrace'
import { Ext, Jump, Section, Value } from './components/ui'
import { Labs, Projects, Skills, type Selection } from './sections/Projects'
import { SystemDesign } from './sections/SystemDesign'
import { GitHub } from './sections/GitHub'

const nav = [
  ['about', 'About'], ['skills', 'Skills'], ['projects', 'Projects'], ['labs', 'Labs'], ['system-design', 'System Design'],
  ['experience', 'Experience'], ['github', 'GitHub'], ['problem-solving', 'Problem Solving'], ['contact', 'Contact'],
] as const

const resume = `./${config.resumeFile}`

function Resume({ className }: { className: string }) {
  return (
    <a href={resume} download target="_blank" rel="noopener noreferrer" className={className}>
      <ArrowDownToLine className="size-4" aria-hidden />Download resume
      {isPlaceholder(config.resumeFile) && <span className="text-xs opacity-75">(placeholder)</span>}
    </a>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-30% 0px -65% 0px' })
    nav.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el) })
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => { io.disconnect(); window.removeEventListener('keydown', esc) }
  }, [])
  const links = (cls: string) => nav.map(([id, label]) => (
    <Jump key={id} to={id} onClick={() => setOpen(false)} className={`${cls} ${active === id ? 'text-ink' : 'text-soft hover:text-ink'}`}>{label}</Jump>
  ))
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/90 backdrop-blur-md">
      <div className="wrap-page flex h-16 items-center justify-between gap-4">
        <Jump to="top" className="inline-flex min-h-11 items-center whitespace-nowrap font-medium"><Value>{config.name}</Value></Jump>
        <nav aria-label="Main" className="hidden items-center gap-4 text-sm lg:flex xl:gap-5">{links('inline-flex min-h-11 items-center whitespace-nowrap transition-colors')}</nav>
        <button type="button" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-md hover:bg-raised lg:hidden">
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>
      {open && <nav id="mobile-nav" aria-label="Main" className="wrap-page grid grid-cols-2 border-t border-line py-3 lg:hidden">{links('flex min-h-11 items-center')}</nav>}
    </header>
  )
}

function Hero() {
  return (
    <section id="top" aria-label="Introduction" className="pb-14 pt-12 md:pb-20 md:pt-20">
      <div className="wrap-page">
        <p className="text-soft"><Value>{config.name}</Value>, {config.experience} of experience</p>
        <h1 className="mt-3 max-w-[19ch] text-hero font-semibold leading-[1.05] tracking-[-0.035em]">Backend systems that stay correct when a dependency fails</h1>
        <p className="mt-5 max-w-3xl font-mono text-sm leading-relaxed text-soft">{config.title}</p>
        <p className="mt-4 max-w-2xl text-soft">I build Java and Spring Boot services for fintech, with a focus on payments, event-driven design and cloud deployment. I also build AI agents with controlled access to tools.</p>
        <div className="mb-10 mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 md:mb-14">
          <Resume className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-ink px-5 text-sm font-medium text-bg transition-colors hover:bg-white sm:w-auto" />
          <Ext href={githubUrl} className="link inline-flex min-h-11 items-center text-sm">GitHub</Ext>
          <Ext href={config.linkedinUrl} className="link inline-flex min-h-11 items-center text-sm">LinkedIn</Ext>
        </div>
        <h2 className="mb-4 text-lg font-medium">What happens to a payment when something goes wrong?</h2>
        <PaymentTrace />
      </div>
    </section>
  )
}

function About() {
  return (
    <Section id="about" title="About">
      <div className="grid gap-10 text-soft md:grid-cols-3">
        <div><h3 className="mb-2 text-lg font-medium text-ink">Backend development</h3><p>I have {config.experience} of experience as a software developer on fintech projects. My main work is Java microservices with Spring Boot, Kafka, Redis, gRPC and Spring Batch.</p></div>
        <div><h3 className="mb-2 text-lg font-medium text-ink">Cloud infrastructure</h3><p>I hold AWS and GCP developer certifications. I am interested in repeatable deployments, narrow permissions and demo environments that cost nothing while idle.</p></div>
        <div><h3 className="mb-2 text-lg font-medium text-ink">Agentic AI</h3><p>I explore agents as backend systems: typed tools, stored state, retry limits and human approval for changes. I also have experience with React, web and mobile applications.</p></div>
      </div>
    </Section>
  )
}

function Experience() {
  return (
    <Section id="experience" title="Experience" intro="Entries with a dashed underline are placeholders for verified details.">
      <ol>
        {config.roles.map((r, i) => (
          <li key={i} className="grid gap-x-12 gap-y-4 border-t border-line py-8 first:border-t-0 first:pt-0 md:grid-cols-[14rem_1fr]">
            <div className="text-sm text-soft"><p><Value>{r.period}</Value></p><p className="mt-1"><Value>{r.domain}</Value></p></div>
            <div>
              <h3 className="text-lg font-medium"><Value>{r.title}</Value>, <Value>{r.company}</Value></h3>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 text-soft marker:text-faint">{r.points.map((p) => <li key={p}><Value>{p}</Value></li>)}</ul>
              <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-faint">{r.stack.map((s) => <span key={s}><Value>{s}</Value></span>)}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="grid gap-x-12 gap-y-4 border-t border-line pt-8 md:grid-cols-[14rem_1fr]">
        <h3 className="text-lg font-medium">Certifications</h3>
        <ul className="space-y-3">
          {config.certifications.map((c) => (
            <li key={c.name} className="flex flex-wrap gap-x-5 gap-y-1 text-soft">
              <span className="text-ink">{c.name}</span><Value>{c.date}</Value>
              {isPlaceholder(c.url) ? <Value>{c.url}</Value> : <Ext href={c.url}>View credential</Ext>}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

const patterns = [
  ['Hash maps and sets', 'Frequency counts, grouping, duplicate detection', 'Idempotency keys and event deduplication'],
  ['Sliding window, two pointers', 'Longest or shortest valid range', 'Request limits over a moving time range'],
  ['Heaps', 'Top K, merging sorted streams', 'Delayed retries ordered by due time'],
  ['Graphs and topological sort', 'Dependencies, cycles, shortest paths', 'Workflow steps and service dependencies'],
  ['Binary search', 'Sorted data and answer ranges', 'Index lookups and capacity limits'],
  ['Dynamic programming', 'Overlapping subproblems', 'Cost and allocation problems'],
]
const javaCore = [
  ['Concurrency', 'Executors, CompletableFuture, locks, atomics and virtual threads. Bounded pools prevent a slow dependency from using every thread.'],
  ['Collections', 'Choosing by access pattern, equals and hashCode contracts, and ConcurrentHashMap behavior.'],
  ['JVM', 'Heap and stack, garbage collection basics, and reading thread and heap dumps.'],
  ['Language', 'Records, sealed interfaces, streams, generics and explicit exception boundaries.'],
  ['OOP and design', 'Encapsulation, composition over inheritance and SOLID principles, with Strategy, Factory, Builder and State used where they remove branching.'],
]

function ProblemSolving() {
  return (
    <Section id="problem-solving" title="Problem Solving" intro={<>Data structures and algorithms, with the backend problem each pattern maps to. LeetCode profile: <Ext href={config.leetcodeUrl}><Value>{config.leetcodeUrl.replace('https://', '')}</Value></Ext></>}>
      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <h3 className="mb-2 text-lg font-medium">DSA patterns</h3>
          <dl>
            {patterns.map(([a, b, c]) => (
              <div key={a} className="grid gap-x-6 gap-y-0.5 border-b border-line py-3.5 text-sm last:border-b-0 sm:grid-cols-[11rem_1fr]">
                <dt className="font-medium">{a}</dt>
                <dd className="text-soft">{b}<span className="block text-faint">In backend work: {c.charAt(0).toLowerCase() + c.slice(1)}</span></dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="mb-2 text-lg font-medium">Core Java</h3>
          <dl>{javaCore.map(([a, b]) => <div key={a} className="border-b border-line py-3.5 text-sm last:border-b-0"><dt className="font-medium">{a}</dt><dd className="mt-0.5 text-soft">{b}</dd></div>)}</dl>
        </div>
      </div>
    </Section>
  )
}

function Contact() {
  const rows = [
    ['Email', `mailto:${config.email}`, config.email],
    ['LinkedIn', config.linkedinUrl, config.linkedinUrl.replace('https://www.', '')],
    ['GitHub', githubUrl, githubUrl.replace('https://', '')],
  ]
  return (
    <Section id="contact" tint title="Contact" intro="Open to backend and platform engineering roles in India.">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <dl className="min-w-0 space-y-1">
          {rows.map(([k, href, v]) => (
            <div key={k} className="grid grid-cols-[5.5rem_1fr] items-center">
              <dt className="text-sm text-faint">{k}</dt>
              <dd className="min-w-0"><Ext href={href} className="inline-flex min-h-11 items-center break-all hover:text-white"><span><Value>{v}</Value></span></Ext></dd>
            </div>
          ))}
          <div className="grid grid-cols-[5.5rem_1fr] items-center"><dt className="text-sm text-faint">Location</dt><dd className="flex min-h-11 items-center"><span><Value>{config.location}</Value></span></dd></div>
        </dl>
        <div className="flex flex-wrap gap-3">
          <a href={`mailto:${config.email}`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 text-sm font-medium text-bg hover:bg-white"><Mail className="size-4" aria-hidden />Send an email</a>
          <Resume className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-5 text-sm font-medium hover:bg-raised" />
        </div>
      </div>
    </Section>
  )
}

export default function App() {
  const [sel, setSel] = useState<Selection>(null)
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">Skip to content</a>
      <Header />
      <main id="main">
        <Hero />
        <About />
        <Skills sel={sel} setSel={setSel} />
        <Projects sel={sel} setSel={setSel} />
        <Labs sel={sel} setSel={setSel} />
        <SystemDesign />
        <Experience />
        <GitHub />
        <ProblemSolving />
        <Contact />
      </main>
      <footer className="border-t border-line py-7 text-sm text-faint">
        <div className="wrap-page flex flex-wrap justify-between gap-3"><span><Value>{config.name}</Value></span><Jump to="top" className="link">Back to top</Jump></div>
      </footer>
    </>
  )
}
