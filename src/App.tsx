import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bookmark,
  Check,
  CircleHelp,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileText,
  Github,
  Globe2,
  Lightbulb,
  Linkedin,
  LoaderCircle,
  Menu,
  MessageCircle,
  MousePointer2,
  Network,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import './index.css'

const GROUP_URL = 'https://www.linkedin.com/groups/10143716/'
const PAGE_URL = 'https://www.linkedin.com/company/datafam-mumbai/'
const DEFAULT_LEADERBOARD_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx_vCZx1R3lSpJD-F6WR5xSzK1QZBGna5fQVccx5ATOP0Re90qr6P7Z4_fMdLdZuxJk/exec'
const LINKEDIN_PATTERN = /^https:\/\/(www\.)?linkedin\.com\/.*$/i
const CURRENT_YEAR = new Date().getFullYear()
const TODAY_KEY = new Intl.DateTimeFormat('sv-SE').format(new Date())
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

type Member = {
  name: string
  totalPoints: number
  linkedinUrl: string
  tier: string
}

type Insight = {
  date: string
  text: string
  author: string
}

type ProjectDraft = {
  name: string
  linkedin: string
  dashboard: string
  notes: string
  savedAt: string
}

const fallbackInsights = [
  { text: 'Every great analysis starts with a better question. Stay curious about the data in front of you.', author: 'DataFam Mumbai' },
  { text: 'A dashboard is more than charts - it is a clearer way to help someone make a decision.', author: 'DataFam Mumbai' },
  { text: 'You do not need to know everything to begin. Pick one small question, then follow the evidence.', author: 'DataFam Mumbai' },
  { text: 'The best way to learn a tool is to use it on a question you actually care about.', author: 'DataFam Mumbai' },
  { text: 'Progress in data is built one experiment, one query, and one shared idea at a time.', author: 'DataFam Mumbai' },
]

function readDailyInsightCache(): Insight | null {
  try {
    const cached = localStorage.getItem('datafam-daily-insight')
    if (!cached) return null
    const parsed: unknown = JSON.parse(cached)
    if (isRecord(parsed) && parsed.date === TODAY_KEY && typeof parsed.text === 'string') {
      return {
        date: TODAY_KEY,
        text: parsed.text,
        author: typeof parsed.author === 'string' ? parsed.author : 'DataFam Mumbai',
      }
    }
  } catch {
    return null
  }
  return null
}

const cachedDailyInsight = readDailyInsightCache()

const days = [
  { name: 'Motivation Monday', tag: 'MON', text: 'Share a quote or a data-world win.', icon: Sparkles },
  { name: 'ToolTip Tuesday', tag: 'TUE', text: 'Drop a Power BI, Excel, or SQL shortcut.', icon: Lightbulb },
  { name: 'What I Did Wednesday', tag: 'WED', text: 'Show a project you made or are making.', icon: BarChart3 },
  { name: 'Think Deep Thursday', tag: 'THU', text: 'Ask a question worth thinking about.', icon: CircleHelp },
  { name: 'Feature Friday', tag: 'FRI', text: 'Celebrate a member or their work.', icon: Trophy },
  { name: 'Skill Saturday', tag: 'SAT', text: 'Share a resource or mini-challenge.', icon: Database },
  { name: 'Quiz Sunday', tag: 'SUN', text: 'Try a fun DAX, Excel, or SQL puzzle.', icon: MessageCircle },
]

const dataSources = [
  {
    name: 'India Open Government Data',
    category: 'PUBLIC DATA  /  INDIA',
    detail: 'Explore datasets published by Indian ministries and public agencies.',
    format: 'CSV  ·  API',
    size: 'VARIES',
    link: 'https://data.gov.in/',
    icon: Globe2,
    tone: 'lime',
  },
  {
    name: 'World Bank Indicators',
    category: 'ECONOMICS  /  GLOBAL',
    detail: 'Compare development indicators, with country-level series for India.',
    format: 'JSON  ·  CSV',
    size: 'VARIES',
    link: 'https://data.worldbank.org/country/india',
    icon: BarChart3,
    tone: 'blue',
  },
  {
    name: 'UN Data',
    category: 'SOCIAL  /  GLOBAL',
    detail: 'Find international statistics on population, trade, and development.',
    format: 'CSV  ·  XLS',
    size: 'VARIES',
    link: 'https://data.un.org/',
    icon: Database,
    tone: 'violet',
  },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function normalizeMembers(payload: unknown): Member[] {
  const rows = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.data)
      ? payload.data
      : []

  return rows.flatMap((row): Member[] => {
    if (!isRecord(row)) return []
    const name = row.name ?? row.full_name
    const points = row.totalPoints ?? row.total_points
    const linkedinUrl = row.linkedinUrl ?? row.linkedin_url
    const tier = row.tier
    if (
      typeof name !== 'string'
      || typeof points !== 'number'
      || !Number.isFinite(points)
      || points < 0
      || typeof linkedinUrl !== 'string'
      || !LINKEDIN_PATTERN.test(linkedinUrl)
    ) return []
    return [{
      name,
      totalPoints: points,
      linkedinUrl,
      tier: typeof tier === 'string' ? tier : 'Community contributor',
    }]
  }).sort((a, b) => b.totalPoints - a.totalPoints)
}

async function fetchMembers(signal?: AbortSignal): Promise<Member[]> {
  const endpoint = import.meta.env.VITE_LEADERBOARD_ENDPOINT || DEFAULT_LEADERBOARD_ENDPOINT
  const response = await fetch(endpoint, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`The community ledger returned an error (${response.status}).`)
  const payload: unknown = await response.json()
  const members = normalizeMembers(payload)
  if (Array.isArray(payload) && payload.length > 0 && members.length === 0) {
    throw new Error('The community ledger data format could not be read.')
  }
  return members
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [pathname])
  return null
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link className="brand" to="/" aria-label="DataFam Mumbai home">
      <img src="/assets/datafam-mark.svg" alt="" width="42" height="42" />
      {!compact && (
        <span className="brand-copy">
          <strong>DataFam</strong>
          <small>MUMBAI · EST. 2025</small>
        </span>
      )}
    </Link>
  )
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/arena', label: 'The arena' },
    { to: '/leaderboard', label: 'Leaderboard' },
    { to: '/datasets', label: 'Data library' },
    { to: '/certificate', label: 'Certificates' },
  ]

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className={`main-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {label}
            </NavLink>
          ))}
          <a className="mobile-join" href={GROUP_URL} target="_blank" rel="noreferrer">
            Join the community <ArrowUpRight size={15} />
          </a>
        </nav>
        <a className="button button-small button-accent header-join" href={GROUP_URL} target="_blank" rel="noreferrer">
          Join the community <ArrowUpRight size={15} />
        </a>
        <button
          type="button"
          className="menu-toggle"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <Brand />
          <p>Curious minds. Shared momentum.</p>
        </div>
        <div className="footer-links">
          <a href={GROUP_URL} target="_blank" rel="noreferrer"><Users size={15} /> LinkedIn group</a>
          <a href={PAGE_URL} target="_blank" rel="noreferrer"><Linkedin size={15} /> Follow the page</a>
          <a href="https://github.com/Gyanankur23/DataFam-Mumbai" target="_blank" rel="noreferrer"><Github size={15} /> GitHub</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {CURRENT_YEAR} DataFam Mumbai</span>
        <span>Made for people who love asking better questions.</span>
      </div>
    </footer>
  )
}

function ParticleGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const ctx = context
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const count = 156
    const points = Array.from({ length: count }, (_, index) => {
      const y = 1 - (index / (count - 1)) * 2
      const radius = Math.sqrt(1 - y * y)
      const angle = Math.PI * (3 - Math.sqrt(5)) * index
      return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius }
    })
    let width = 0
    let height = 0
    let frame = 0
    let rotation = 0
    let pointerX = 0
    let pointerY = 0

    const resize = () => {
      const box = canvas.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = box.width
      height = box.height
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    const move = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect()
      pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.55
      pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.35
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const radius = Math.min(width, height) * 0.39
      const centerX = width * 0.5
      const centerY = height * 0.5
      const angle = rotation + pointerX
      const sin = Math.sin(angle)
      const cos = Math.cos(angle)
      const tilt = pointerY + 0.14
      const sinTilt = Math.sin(tilt)
      const cosTilt = Math.cos(tilt)
      const projected = points.map((point) => {
        const x = point.x * cos - point.z * sin
        const z = point.x * sin + point.z * cos
        const y = point.y * cosTilt - z * sinTilt
        const depth = point.y * sinTilt + z * cosTilt
        const perspective = 1 / (1.7 - depth * 0.35)
        return {
          x: centerX + x * radius * perspective,
          y: centerY + y * radius * perspective,
          depth,
          size: Math.max(0.7, (depth + 1.1) * 1.25),
        }
      })

      ctx.lineWidth = 0.65
      for (let i = 0; i < projected.length; i += 1) {
        for (let j = i + 1; j < projected.length; j += 1) {
          const a = projected[i]
          const b = projected[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const distance = dx * dx + dy * dy
          if (distance < radius * radius * 0.018 && a.depth + b.depth > -0.5) {
            ctx.strokeStyle = `rgba(52, 220, 199, ${Math.max(0.025, (1 - distance / (radius * radius * 0.018)) * 0.16)})`
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }

      projected.forEach(({ x, y, depth, size }) => {
        ctx.beginPath()
        ctx.arc(x, y, size, 0, Math.PI * 2)
        ctx.fillStyle = depth > 0
          ? `rgba(106, 255, 232, ${0.34 + (depth + 1) * 0.3})`
          : `rgba(62, 165, 165, ${0.16 + (depth + 1) * 0.15})`
        ctx.fill()
      })

      ctx.beginPath()
      ctx.ellipse(centerX, centerY, radius * 1.34, radius * 0.39, -0.29 + pointerY, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(58, 217, 193, 0.24)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(centerX, centerY, radius * 1.2, radius * 0.55, 0.62, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(92, 113, 243, 0.2)'
      ctx.stroke()

      if (!reducedMotion) {
        rotation += 0.0025
        frame = window.requestAnimationFrame(draw)
      }
    }

    resize()
    draw()
    canvas.addEventListener('pointermove', move)
    const observer = new ResizeObserver(() => {
      resize()
      if (reducedMotion) draw()
    })
    observer.observe(canvas)
    return () => {
      canvas.removeEventListener('pointermove', move)
      observer.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [])

  return <canvas className="particle-globe" ref={canvasRef} aria-hidden="true" />
}

function SectionHeading({ eyebrow, title, copy, centered = false }: {
  eyebrow: string
  title: ReactNode
  copy?: string
  centered?: boolean
}) {
  return (
    <div className={`section-heading${centered ? ' centered' : ''}`}>
      <span className="eyebrow"><span className="eyebrow-dot" />{eyebrow}</span>
      <h2>{title}</h2>
      {copy && <p>{copy}</p>}
    </div>
  )
}

function PageIntro({ label, title, copy, children }: {
  label: string
  title: ReactNode
  copy: string
  children?: ReactNode
}) {
  return (
    <section className="page-intro">
      <div className="page-intro-content">
        <span className="eyebrow"><span className="eyebrow-dot" />{label}</span>
        <h1>{title}</h1>
        <p>{copy}</p>
        {children}
      </div>
      <div className="intro-orbit" aria-hidden="true">
        <div className="orbit-ring orbit-ring-one" />
        <div className="orbit-ring orbit-ring-two" />
        <div className="orbit-core"><Network size={34} strokeWidth={1.3} /></div>
        <span className="orbit-node orbit-node-one" />
        <span className="orbit-node orbit-node-two" />
      </div>
    </section>
  )
}

function InsightCard() {
  const [insight, setInsight] = useState<Insight | null>(cachedDailyInsight)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (insight) return
    let active = true
    const today = TODAY_KEY
    const fallback = fallbackInsights[new Date().getDate() % fallbackInsights.length]
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 6500)
    fetch('/api/daily-insight', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Insight service unavailable')
        return response.json() as Promise<{ text?: unknown; author?: unknown }>
      })
      .then((result) => {
        if (!active || typeof result.text !== 'string' || result.text.trim().length === 0) return
        const fresh = {
          date: today,
          text: result.text.trim(),
          author: typeof result.author === 'string' ? result.author : 'DataFam Mumbai',
        }
        setInsight(fresh)
        try {
          localStorage.setItem('datafam-daily-insight', JSON.stringify(fresh))
        } catch {
          // A storage-restricted browser still gets today's insight in the current view.
        }
      })
      .catch(() => {
        if (!active) return
        const fresh = { date: today, ...fallback }
        setInsight(fresh)
        try {
          localStorage.setItem('datafam-daily-insight', JSON.stringify(fresh))
        } catch {
          // A storage-restricted browser still gets today's fallback in the current view.
        }
      })
      .finally(() => window.clearTimeout(timeout))

    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [insight])

  return (
    <aside className="insight-card glass-card">
      <div className="insight-top">
        <span className="insight-icon"><Sparkles size={16} /></span>
        <span className="mono-label">A LITTLE SIGNAL FOR TODAY</span>
        <span className="live-indicator"><i /> DAILY</span>
      </div>
      {!insight ? (
        <div className="insight-loading" aria-label="Loading daily insight">
          <span /><span /><span />
        </div>
      ) : (
        <>
          <blockquote>{insight.text}</blockquote>
          <div className="insight-bottom">
            <span>— {insight.author}</span>
            <div className="insight-actions">
              <span>{`${insight.date.slice(-2)} ${MONTHS[Number(insight.date.slice(5, 7)) - 1]}`}</span>
              <button type="button" className="icon-action" aria-label="Copy today's insight" onClick={() => {
                navigator.clipboard.writeText(insight.text).then(() => {
                  setCopied(true)
                  window.setTimeout(() => setCopied(false), 1800)
                }).catch(() => setCopied(false))
              }}>{copied ? <Check size={13} /> : <Copy size={13} />}</button>
            </div>
          </div>
        </>
      )}
    </aside>
  )
}

function HomePage() {
  return (
    <>
      <section className="home-hero">
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-copy">
          <div className="hero-kicker"><span className="pulse-dot" /> A COMMUNITY FOR CURIOUS MINDS</div>
          <h1>
            Your next big idea<br />
            starts with <span className="text-gradient">a question.</span>
          </h1>
          <p className="hero-lede">
            A welcoming corner of Mumbai's data community to learn out loud, build together, and turn curiosity into craft.
          </p>
          <div className="hero-actions">
            <a className="button button-accent" href={GROUP_URL} target="_blank" rel="noreferrer">
              Find your people <ArrowUpRight size={16} />
            </a>
            <Link className="button button-quiet" to="/arena">
              Explore the arena <ArrowRight size={16} />
            </Link>
          </div>
          <div className="hero-social-proof">
            <div className="avatar-stack" aria-hidden="true">
              <span>DF</span><span>SQL</span><span>BI</span><span>+</span>
            </div>
            <span><strong>3,500+</strong> learners sharing the journey</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="visual-glow" />
          <ParticleGlobe />
          <div className="visual-label label-top"><i /> DATA IN MOTION <span>19° 04' N</span></div>
          <div className="visual-label label-bottom"><span>LEARN / SHARE / GROW</span><ArrowDownRight size={14} /></div>
          <div className="float-chip chip-query"><span className="chip-icon"><Database size={15} /></span><span><b>SELECT *</b><small>FROM curiosity</small></span></div>
          <div className="float-chip chip-chart"><BarChart3 size={15} /><div className="spark-bars"><i /><i /><i /><i /><i /><i /></div><span>ideas, compounding</span></div>
          <div className="visual-coordinates">19.0760° N<br />72.8777° E</div>
        </div>
        <div className="hero-scroll"><span>SCROLL TO EXPLORE</span><div /></div>
      </section>

      <section className="proof-strip">
        <div className="proof-item"><span className="proof-number">3,504<span>+</span></span><span className="proof-label">community members</span></div>
        <div className="proof-divider" />
        <div className="proof-item"><span className="proof-number">300K<span>+</span></span><span className="proof-label">average annual post views</span></div>
        <div className="proof-divider" />
        <div className="proof-item proof-note"><span className="proof-label">Rooted in Mumbai.<br /><strong>Open to the world.</strong></span><Globe2 size={26} /></div>
      </section>

      <section className="section home-about">
        <div className="about-copy">
          <SectionHeading
            eyebrow="A GOOD PLACE TO BEGIN"
            title={<>Data gets better<br />when it's shared.</>}
            copy="We bring students, self-learners, and early-career folks together to make learning feel less like a solo project."
          />
          <Link className="text-link" to="/datasets">See what you can explore <ArrowRight size={16} /></Link>
          <div className="about-official-image">
            <img src="/assets/datafam-linkedin-cover.jpg" alt="DataFam Mumbai's official LinkedIn cover: Learn. Share. Grow." />
            <span>LEARN · SHARE · GROW</span>
          </div>
        </div>
        <div className="about-points">
          {[
            { number: '01', title: 'Learn together', text: 'Make room for beginner questions, shared notes, and practical feedback.' },
            { number: '02', title: 'Build in public', text: 'Give student-led projects the visibility and encouragement they deserve.' },
            { number: '03', title: 'Grow with purpose', text: 'Build confidence, leadership, and the skills to take your next step.' },
          ].map((item) => (
            <article className="about-point" key={item.number}>
              <span className="point-number">{item.number}</span>
              <div><h3>{item.title}</h3><p>{item.text}</p></div>
              <ArrowUpRight size={17} />
            </article>
          ))}
        </div>
      </section>

      <section className="section insight-section">
        <div className="insight-section-copy">
          <span className="eyebrow"><span className="eyebrow-dot" />THE DAILY SIGNAL</span>
          <h2>A small thought.<br /><span className="text-gradient">A fresh perspective.</span></h2>
          <p>A daily nudge for your next question, query, or creative detour.</p>
        </div>
        <InsightCard />
      </section>

      <section className="section rhythm-section">
        <div className="rhythm-head">
          <SectionHeading
            eyebrow="A WEEKLY REASON TO SHOW UP"
            title="Make a little room for data."
            copy="Seven easy prompts. No perfect portfolio needed - just bring what you're learning."
          />
          <a className="text-link" href={PAGE_URL} target="_blank" rel="noreferrer">Follow the weekly prompts <ArrowUpRight size={15} /></a>
        </div>
        <div className="weekly-grid">
          {days.map(({ name, tag, text, icon: Icon }) => (
            <article className="day-card" key={tag}>
              <div className="day-card-top"><span>{tag}</span><Icon size={16} /></div>
              <h3>{name}</h3>
              <p>{text}</p>
              <span className="day-arrow"><ArrowUpRight size={15} /></span>
            </article>
          ))}
        </div>
      </section>

      <section className="join-banner">
        <div className="join-banner-glow" />
        <div className="join-copy">
          <span className="eyebrow"><span className="eyebrow-dot" />THE NEXT CHAPTER IS YOURS</span>
          <h2>Bring your curiosity.<br /><span className="text-gradient">We'll bring the community.</span></h2>
          <p>There is a place for your questions, your experiments, and the work you have not shared yet.</p>
        </div>
        <a className="button button-accent" href={GROUP_URL} target="_blank" rel="noreferrer">
          Join DataFam Mumbai <ArrowUpRight size={16} />
        </a>
        <div className="join-mark" aria-hidden="true">DF<span>↗</span></div>
      </section>
    </>
  )
}

function ArenaPage() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [drafts, setDrafts] = useState<ProjectDraft[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem('datafam-project-drafts') ?? '[]')
      return Array.isArray(value) ? value.filter((draft): draft is ProjectDraft =>
        isRecord(draft)
        && typeof draft.name === 'string'
        && typeof draft.linkedin === 'string'
        && typeof draft.dashboard === 'string'
        && typeof draft.notes === 'string'
        && typeof draft.savedAt === 'string'
      ) : []
    } catch {
      return []
    }
  })

  function removeDraft(savedAt: string) {
    const updated = drafts.filter((draft) => draft.savedAt !== savedAt)
    try {
      localStorage.setItem('datafam-project-drafts', JSON.stringify(updated))
      setDrafts(updated)
    } catch {
      setStatus('error')
      setMessage('Could not update local drafts in this browser.')
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()
    const linkedin = String(data.get('linkedin') ?? '').trim()
    const dashboard = String(data.get('dashboard') ?? '').trim()
    const endpoint = import.meta.env.VITE_FORMSPREE_ENDPOINT

    if (name.length < 2) {
      setStatus('error')
      setMessage('Please enter a name with at least two characters.')
      return
    }
    if (!LINKEDIN_PATTERN.test(linkedin)) {
      setStatus('error')
      setMessage('Use a LinkedIn profile URL that starts with https://linkedin.com/.')
      return
    }
    try {
      const parsedDashboard = new URL(dashboard)
      if (!['http:', 'https:'].includes(parsedDashboard.protocol)) throw new Error('Invalid protocol')
    } catch {
      setStatus('error')
      setMessage('Enter a complete dashboard URL, including https://.')
      return
    }
    setStatus('submitting')
    setMessage('')
    try {
      if (!endpoint) {
        const key = 'datafam-project-drafts'
        const existing = JSON.parse(localStorage.getItem(key) ?? '[]')
        if (!Array.isArray(existing)) throw new Error('Saved drafts could not be read.')
        const draft: ProjectDraft = {
          name,
          linkedin,
          dashboard,
          notes: String(data.get('notes') ?? '').trim(),
          savedAt: new Date().toISOString(),
        }
        existing.unshift(draft)
        const updated = existing.slice(0, 20) as ProjectDraft[]
        localStorage.setItem(key, JSON.stringify(updated))
        setDrafts(updated)
        setStatus('success')
        setMessage('Saved privately on this device. It has not been sent to the community.')
        form.reset()
        return
      }
      const response = await fetch(endpoint, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) throw new Error(`Submission failed (${response.status}). Please try again.`)
      setStatus('success')
      setMessage('Your project is in. Thanks for building with DataFam!')
      form.reset()
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'We could not submit this right now. Please try again.')
    }
  }

  return (
    <>
      <PageIntro
        label="MAKE SOMETHING. SHOW THE WORK."
        title={<>The challenge<br /><span className="text-gradient">is yours.</span></>}
        copy="A low-pressure space to practise with real data, build a dashboard, and share what you discovered."
      >
        <a className="button button-quiet" href="#submit-work">Submit your project <ArrowDownRight size={16} /></a>
      </PageIntro>
      <section className="arena-layout">
        <div className="arena-main">
          <div className="challenge-card">
            <div className="challenge-top">
              <span className="challenge-badge"><Sparkles size={14} /> OPEN CHALLENGE</span>
              <span className="mono-label">COMMUNITY PROMPT  /  001</span>
            </div>
            <h2>Find the story<br />inside the numbers.</h2>
            <p>Pick a dataset that makes you curious. Ask one thoughtful question, explore the data, and build a visual that helps someone else see what you saw.</p>
            <div className="challenge-footer">
              <span><Database size={15} /> Your dataset, your tools</span>
              <span><Users size={15} /> All skill levels welcome</span>
            </div>
            <div className="challenge-index" aria-hidden="true">01</div>
          </div>
          <div className="submit-card" id="submit-work">
            <div className="submit-card-heading">
              <span className="eyebrow"><span className="eyebrow-dot" />SHARE YOUR WORK</span>
              <h2>Put your project<br />out in the world.</h2>
              <p>No account, no gatekeeping. Just a link to something you made.</p>
            </div>
            <form className="submission-form" onSubmit={handleSubmit} noValidate>
              <div className="field-row">
                <label className="form-field">
                  <span>Your name</span>
                  <input name="name" autoComplete="name" minLength={2} placeholder="How should we credit you?" required />
                </label>
                <label className="form-field">
                  <span>LinkedIn profile</span>
                  <input name="linkedin" type="url" autoComplete="url" placeholder="https://linkedin.com/in/you" required />
                </label>
              </div>
              <label className="form-field">
                <span>Dashboard or project URL</span>
                <input name="dashboard" type="url" placeholder="https://your-project.com" required />
              </label>
              <label className="form-field">
                <span>What did you explore? <i>Optional</i></span>
                <textarea name="notes" rows={3} placeholder="A question, a finding, or a tool you used..." />
              </label>
              <div className="honeypot" aria-hidden="true">
                <label>Leave this field empty<input name="_gotcha" tabIndex={-1} autoComplete="off" /></label>
              </div>
              <div className="submit-bottom">
                <span className="privacy-note"><MousePointer2 size={14} /> Your links are shared only with the community.</span>
                <button className="button button-accent" type="submit" disabled={status === 'submitting'}>
                  {status === 'submitting' ? <><LoaderCircle className="spin" size={16} /> Saving</> : <>{import.meta.env.VITE_FORMSPREE_ENDPOINT ? 'Send project' : 'Save a local draft'} <Send size={15} /></>}
                </button>
              </div>
              {status !== 'idle' && (
                <div className={`form-feedback ${status}`} role="status" aria-live="polite">
                  {status === 'success' ? <Check size={17} /> : status === 'error' ? <CircleHelp size={17} /> : <LoaderCircle className="spin" size={17} />}
                  <span>{status === 'submitting' ? 'Sending your project...' : message}</span>
                </div>
              )}
            </form>
            <details className="draft-box">
              <summary>My private drafts <span>{drafts.length}</span></summary>
              {drafts.length === 0 ? <p>No local drafts yet. They stay on this device.</p> : drafts.map((draft) => (
                <div className="draft-row" key={draft.savedAt}>
                  <a href={draft.dashboard} target="_blank" rel="noreferrer"><strong>{draft.name}</strong><span>{draft.dashboard}</span></a>
                  <button type="button" className="icon-action" aria-label={`Delete ${draft.name}'s local draft`} onClick={() => removeDraft(draft.savedAt)}><Trash2 size={13} /></button>
                </div>
              ))}
            </details>
          </div>
        </div>
        <aside className="arena-sidebar">
          <div className="sidebar-card">
            <span className="mono-label">A FEW FRIENDLY NOTES</span>
            <div className="tip-item"><span>01</span><p><strong>Start where you are.</strong> Spreadsheets, SQL, Python - use what you know.</p></div>
            <div className="tip-item"><span>02</span><p><strong>Show the process.</strong> A thoughtful question matters more than a polished dashboard.</p></div>
            <div className="tip-item"><span>03</span><p><strong>Make it yours.</strong> Any public dataset and point of view are welcome.</p></div>
          </div>
          <Link className="sidebar-link" to="/datasets"><Database size={17} /><span><b>Need a dataset?</b><small>Browse the open data library</small></span><ArrowUpRight size={15} /></Link>
        </aside>
      </section>
    </>
  )
}

function LeaderboardPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sortDescending, setSortDescending] = useState(true)
  const [refreshCount, setRefreshCount] = useState(0)
  const [query, setQuery] = useState('')
  const sortedMembers = useMemo(
    () => members
      .filter((member) => member.name.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => sortDescending ? b.totalPoints - a.totalPoints : a.totalPoints - b.totalPoints),
    [members, sortDescending, query],
  )

  useEffect(() => {
    const controller = new AbortController()
    fetchMembers(controller.signal)
      .then(setMembers)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load the leaderboard.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [refreshCount])

  function refreshLeaderboard() {
    setError('')
    setLoading(true)
    setRefreshCount((count) => count + 1)
  }

  return (
    <>
      <PageIntro
        label="CELEBRATE THE WORK"
        title={<>Good work<br /><span className="text-gradient">travels.</span></>}
        copy="A little recognition goes a long way. This is where community projects, shared knowledge, and generous feedback get their moment."
      >
        <span className="ledger-note"><span className="pulse-dot" /> COMMUNITY LEDGER</span>
      </PageIntro>
      <section className="leaderboard-section">
        <div className="leaderboard-heading">
          <div><span className="eyebrow"><span className="eyebrow-dot" />THE COMMUNITY BOARD</span><h2>People moving<br />the data forward.</h2></div>
          <div className="leaderboard-tools">
            <p>Sorted by contribution points<br />and updated from the community ledger.</p>
            <button type="button" className="button button-quiet refresh-button" disabled={loading} onClick={refreshLeaderboard}>
              <RefreshCw className={loading ? 'spin' : ''} size={14} /> Refresh
            </button>
          </div>
        </div>
        <div className="leaderboard-shell">
          <div className="table-topline"><span><i /> LIVE CONTRIBUTIONS</span><span>POINTS  ↓</span></div>
          {loading ? (
            <div className="table-loading" role="status"><LoaderCircle className="spin" size={18} /> Syncing the community ledger...</div>
          ) : error ? (
            <div className="empty-board error-board">
              <div className="empty-icon"><Database size={22} /></div>
              <h3>Ledger not connected yet</h3>
              <p>{error} Check the configured <code>VITE_LEADERBOARD_ENDPOINT</code> and community ledger.</p>
            </div>
          ) : members.length === 0 ? (
            <div className="empty-board">
              <div className="empty-icon"><Trophy size={22} /></div>
              <span className="mono-label">NEXT UP: YOU</span>
              <h3>Awaiting challengers.</h3>
              <p>This board is ready for its first community contributions.</p>
              <Link className="button button-quiet" to="/arena">Share a project <ArrowRight size={15} /></Link>
            </div>
          ) : (
            <>
              <label className="leaderboard-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a contributor..." aria-label="Search contributors" /></label>
              <div className="leaderboard-table-wrap">
                <table className="leaderboard-table">
                    <thead><tr><th>RANK</th><th>CONTRIBUTOR</th><th>COMMUNITY TIER</th><th aria-sort={sortDescending ? 'descending' : 'ascending'}><button type="button" className="sort-button" onClick={() => setSortDescending((descending) => !descending)}>POINTS&nbsp; {sortDescending ? '↓' : '↑'}</button></th><th><span className="sr-only">Profile</span></th></tr></thead>
                  <tbody>
                      {sortedMembers.map((member, index) => (
                      <tr className={index < 3 ? `rank-${index + 1}` : ''} key={`${member.linkedinUrl}-${member.name}`}>
                        <td><span className="rank-number">{String(index + 1).padStart(2, '0')}</span></td>
                        <td><a className="contributor-name" href={member.linkedinUrl} target="_blank" rel="noreferrer">{member.name}</a></td>
                        <td><span className="tier-pill">{member.tier}</span></td>
                        <td className="points-cell">{member.totalPoints.toLocaleString()}</td>
                        <td><a className="row-profile" href={member.linkedinUrl} target="_blank" rel="noreferrer" aria-label={`Open ${member.name}'s LinkedIn profile`}><ArrowUpRight size={15} /></a></td>
                      </tr>
                    ))}
                    {sortedMembers.length === 0 && <tr><td colSpan={5} className="no-results">No contributors match “{query}”.</td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="ledger-footnote"><i /> Contributions are sorted by total points. Keep showing up for one another.</p>
            </>
          )}
        </div>
      </section>
      <section className="leaderboard-cta">
        <span className="eyebrow"><span className="eyebrow-dot" />EVERY CONTRIBUTION COUNTS</span>
        <h2>Share what you know.<br /><span className="text-gradient">Make room for someone else.</span></h2>
        <Link className="button button-accent" to="/arena">Add your project <ArrowRight size={15} /></Link>
      </section>
    </>
  )
}

function DatasetsPage() {
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const [region, setRegion] = useState<'all' | 'india' | 'global'>('all')
  const [savedOnly, setSavedOnly] = useState(false)
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem('datafam-saved-datasets') ?? '[]')
      return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
    } catch {
      return []
    }
  })
  const visibleSources = dataSources.filter((source) => {
    const matchesText = `${source.name} ${source.detail} ${source.category}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchesRegion = region === 'all' || source.category.toLowerCase().includes(region)
    const matchesSaved = !savedOnly || saved.includes(source.name)
    return matchesText && matchesRegion && matchesSaved
  })

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function toggleSaved(name: string) {
    const updated = saved.includes(name) ? saved.filter((item) => item !== name) : [...saved, name]
    setSaved(updated)
    try {
      localStorage.setItem('datafam-saved-datasets', JSON.stringify(updated))
    } catch {
      setSavedOnly(false)
    }
  }

  return (
    <>
      <PageIntro
        label="THE OPEN DATA SHELF"
        title={<>Start with data.<br /><span className="text-gradient">Find a story.</span></>}
        copy="A few trusted places to find public data. Pick something interesting, follow a question, and see where it takes you."
      >
        <span className="ledger-note"><Database size={15} /> OPEN BY DESIGN</span>
      </PageIntro>
      <section className="datasets-section">
        <div className="dataset-intro">
          <div><span className="eyebrow"><span className="eyebrow-dot" />A GOOD FIRST CLICK</span><h2>Public data.<br />Possibility included.</h2></div>
          <p>These are starting points, not assignments. Always check the source page for the latest license, update schedule, and field definitions before you publish an analysis.</p>
        </div>
        <div className="dataset-controls">
          <label className="dataset-search"><Search size={16} /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search datasets, topics, regions..." aria-label="Search datasets" /><kbd>⌘ K</kbd></label>
          <div className="dataset-filters" aria-label="Filter datasets">
            {(['all', 'india', 'global'] as const).map((value) => <button key={value} type="button" className={`filter-chip${region === value ? ' selected' : ''}`} onClick={() => setRegion(value)}>{value === 'all' ? 'Everything' : value === 'india' ? 'India' : 'Global'}</button>)}
            <button type="button" className={`filter-chip saved-filter${savedOnly ? ' selected' : ''}`} aria-pressed={savedOnly} onClick={() => setSavedOnly((only) => !only)}><Bookmark size={13} /> Saved {saved.length > 0 && <span>{saved.length}</span>}</button>
          </div>
        </div>
        <div className="dataset-grid">
          {visibleSources.map(({ name, category, detail, format, size, link, icon: Icon, tone }, index) => (
            <article className={`dataset-card tone-${tone}`} key={name}>
              <div className="dataset-card-top"><span className="dataset-icon"><Icon size={18} /></span><div className="dataset-card-actions"><span className="mono-label">0{index + 1}</span><button type="button" className={`bookmark-button${saved.includes(name) ? ' saved' : ''}`} aria-label={`${saved.includes(name) ? 'Remove' : 'Save'} ${name}`} aria-pressed={saved.includes(name)} onClick={() => toggleSaved(name)}><Bookmark size={15} fill={saved.includes(name) ? 'currentColor' : 'none'} /></button></div></div>
              <span className="dataset-category">{category}</span>
              <h3>{name}</h3>
              <p>{detail}</p>
              <div className="dataset-card-foot"><span><b>FORMAT</b>{format}</span><span><b>SIZE</b>{size}</span><a href={link} target="_blank" rel="noreferrer" aria-label={`Open ${name}`}><ArrowUpRight size={17} /></a></div>
            </article>
          ))}
          {visibleSources.length === 0 && <div className="dataset-empty"><Search size={20} /><strong>No matches this time.</strong><span>Try another topic or turn off the saved filter.</span></div>}
        </div>
        <div className="dataset-callout">
          <div className="callout-icon"><FileText size={20} /></div>
          <div><span className="mono-label">KEEP EXPLORING</span><h3>Looking for something specific?</h3><p>Search India's public data catalog by topic, state, or department.</p></div>
          <a className="button button-quiet" href="https://data.gov.in/search" target="_blank" rel="noreferrer">Explore data.gov.in <ExternalLink size={15} /></a>
        </div>
      </section>
      <section className="dataset-note"><span><Lightbulb size={17} /> Give the source a little love: credit the publisher and respect the dataset's terms.</span><Link className="text-link" to="/arena">Turn a find into a project <ArrowRight size={15} /></Link></section>
    </>
  )
}

function CertificatePage() {
  const [profileUrl, setProfileUrl] = useState('')
  const [member, setMember] = useState<Member | null>(null)
  const [status, setStatus] = useState<'idle' | 'checking' | 'ready' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [generating, setGenerating] = useState(false)
  const certificateRef = useRef<HTMLDivElement>(null)

  async function verifyProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanUrl = profileUrl.trim()
    if (!LINKEDIN_PATTERN.test(cleanUrl)) {
      setStatus('error')
      setMessage('Enter a LinkedIn profile URL starting with https://.')
      return
    }

    setStatus('checking')
    setMessage('')
    setMember(null)
    try {
      const candidates = await fetchMembers()
      const match = candidates.find((candidate) => {
        try {
          return new URL(candidate.linkedinUrl).href.replace(/\/$/, '').toLowerCase()
            === new URL(cleanUrl).href.replace(/\/$/, '').toLowerCase()
        } catch {
          return false
        }
      })
      if (!match) {
        setStatus('error')
        setMessage('We could not find this profile on the current community ledger.')
        return
      }
      setMember(match)
      setStatus('ready')
    } catch (cause) {
      setStatus('error')
      setMessage(cause instanceof Error ? cause.message : 'The community ledger could not be checked.')
    }
  }

  async function downloadCertificate() {
    const element = certificateRef.current
    if (!element || !member) return
    setGenerating(true)
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ])
      await document.fonts.ready
      const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#0b0f19', useCORS: false })
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 297, 210, undefined, 'FAST')
      pdf.save(`datafam-${member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-certificate.pdf`)
    } catch (cause) {
      setStatus('error')
      setMessage(cause instanceof Error ? `Certificate could not be generated: ${cause.message}` : 'Certificate could not be generated. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <>
      <PageIntro
        label="A LITTLE RECOGNITION"
        title={<>Your work<br /><span className="text-gradient">deserves a frame.</span></>}
        copy="Verify a LinkedIn profile on the community ledger and create a shareable DataFam contribution certificate."
      >
        <span className="ledger-note"><span className="pulse-dot" /> LEDGER VERIFIED</span>
      </PageIntro>
      <section className="certificate-section">
        <div className="certificate-form-card">
          <div className="certificate-step"><span>01</span><span className="mono-label">FIND YOUR CONTRIBUTION</span></div>
          <h2>Who's the<br />data person?</h2>
          <p>Enter the LinkedIn profile URL linked to your work on the community leaderboard.</p>
          <form className="verify-form" onSubmit={verifyProfile}>
            <label className="form-field">
              <span>LinkedIn profile URL</span>
              <input value={profileUrl} onChange={(event) => setProfileUrl(event.target.value)} type="url" placeholder="https://linkedin.com/in/you" required />
            </label>
            <button type="submit" className="button button-accent" disabled={status === 'checking'}>
              {status === 'checking' ? <><LoaderCircle className="spin" size={16} /> Checking</> : <>Verify my work <ArrowRight size={16} /></>}
            </button>
            {status === 'ready' && member && <div className="form-feedback success" role="status"><Check size={17} /><span>Found {member.name} - {member.tier}.</span></div>}
            {status === 'error' && <div className="form-feedback error" role="alert"><CircleHelp size={17} /><span>{message}</span></div>}
          </form>
        </div>
        <div className="certificate-preview-card">
          <span className="eyebrow"><span className="eyebrow-dot" />YOUR CERTIFICATE</span>
          {member ? (
            <>
              <div className="mini-certificate">
                <div className="mini-certificate-brand"><img src="/assets/datafam-mark.svg" alt="" /> DATAFAM MUMBAI</div>
                <span className="mini-certificate-kicker">COMMUNITY CONTRIBUTION</span>
                <strong>{member.name}</strong>
                <span className="mini-certificate-tier">{member.tier}</span>
                <span className="mini-certificate-date">LEARN · SHARE · GROW</span>
              </div>
              <button type="button" className="button button-accent download-button" onClick={downloadCertificate} disabled={generating}>
                {generating ? <><LoaderCircle className="spin" size={16} /> Creating PDF</> : <>Download certificate <Download size={16} /></>}
              </button>
            </>
          ) : (
            <div className="certificate-placeholder">
              <div className="certificate-placeholder-mark"><Trophy size={26} /></div>
              <h3>Your next milestone,<br />beautifully documented.</h3>
              <p>Your verified name and community tier will appear here.</p>
            </div>
          )}
        </div>
      </section>
      <div className="certificate-hidden" aria-hidden="true">
        <div className="certificate-print" ref={certificateRef}>
          <div className="certificate-print-border">
            <div className="certificate-print-top"><img src="/assets/datafam-mark.svg" alt="" /><span>DATAFAM MUMBAI</span></div>
            <div className="certificate-print-stars">✳ &nbsp; ✦ &nbsp; ✳</div>
            <span className="certificate-print-overline">CERTIFICATE OF CONTRIBUTION</span>
            <span className="certificate-print-small">PRESENTED WITH APPRECIATION TO</span>
            <h2>{member?.name ?? 'Your name'}</h2>
            <div className="certificate-print-rule" />
            <p>For showing up, sharing knowledge, and helping our data community grow.</p>
            <span className="certificate-print-tier">{member?.tier ?? 'Community contributor'}</span>
            <div className="certificate-print-footer"><span>LEARN · SHARE · GROW</span><span>{CURRENT_YEAR}  /  MUMBAI, INDIA</span></div>
          </div>
        </div>
      </div>
    </>
  )
}

function NotFoundPage() {
  return (
    <section className="not-found">
      <span className="mono-label">404  /  OFF THE MAP</span>
      <h1>This page is<br /><span className="text-gradient">still a question.</span></h1>
      <Link to="/" className="button button-accent"><ArrowLeft size={15} /> Back to the beginning</Link>
    </section>
  )
}

function AppShell() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/arena" element={<ArenaPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/datasets" element={<DatasetsPage />} />
          <Route path="/certificate" element={<CertificatePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}
