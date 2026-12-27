import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { nameOf, sites, ui } from './content.js'
import Icon from './components/Icon.jsx'
import Menu from './components/Menu.jsx'
import Sheet from './components/Sheet.jsx'
import SoundButton from './components/SoundButton.jsx'
import World from './components/World.jsx'

const fromHash = () => sites.find((s) => s.id === window.location.hash.slice(1))?.id ?? null
const initialLang = () => {
  const saved = localStorage.getItem('lang')
  if (saved === 'fr' || saved === 'en') return saved
  return navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}
/** Le réglage du système décide au départ, le bouton du site a le dernier mot. */
const initialMotion = () => {
  const saved = localStorage.getItem('motion')
  return saved ? saved === 'on' : !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
const touch = window.matchMedia('(pointer: coarse)').matches

export default function App() {
  const [lang, setLang] = useState(initialLang)
  const [motion, setMotion] = useState(initialMotion)
  const [selected, setSelected] = useState(fromHash)
  const [menu, setMenu] = useState(false)
  const [near, setNear] = useState(null)
  const [mode, setMode] = useState('orbit')
  const [world, setWorld] = useState('home')
  const [socks, setSocks] = useState({ found: 0, total: 5 })
  const [toast, setToast] = useState(null)
  const [help, setHelp] = useState(true)
  const [game, setGame] = useState(null)
  const nearRef = useRef(null)
  const t = ui[lang]
  const site = sites.find((s) => s.id === selected)

  useEffect(() => { document.documentElement.lang = lang; localStorage.setItem('lang', lang) }, [lang])
  useEffect(() => { document.documentElement.dataset.motion = motion ? 'on' : 'off' }, [motion])
  useEffect(() => { document.title = site ? `${nameOf(site, lang)} · Emrah Oztek` : t.title }, [site, lang, t])

  // L'adresse suit la fiche ouverte : chaque projet a son lien, et le bouton Retour fonctionne.
  const select = useCallback((id) => {
    if (id !== fromHash()) window.history.pushState(null, '', id ? `#${id}` : window.location.pathname)
    setSelected(id)
    setMenu(false)
    if (!id) document.querySelector('.world canvas')?.focus({ preventScroll: true })
  }, [])
  const closeMenu = useCallback(() => {
    setMenu(false)
    document.querySelector('.world canvas')?.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    const sync = () => { setSelected(fromHash()); setMenu(false) }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  // Fiche ouverte depuis le menu ou un lien : on dépose le touriste devant.
  useEffect(() => { if (game && selected && nearRef.current !== selected) game.goTo(selected) }, [game, selected])

  const events = useMemo(() => ({
    onNear: (id) => { nearRef.current = id; setNear(id); if (id) setHelp(false) },
    onOpen: select,
    onMode: (m, id) => { setMode(m); if (id) setWorld(id); if (m === 'fly') { setHelp(false); setToast({ id: 'fly' }) } },
    onSock: (found, total) => { setSocks({ found, total }); setToast({ id: found === total ? 'socks' : 'sock' }) },
    onToast: (id) => setToast({ id }),
  }), [select])
  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 5500)
    return () => clearTimeout(timer)
  }, [toast])

  const step = useCallback((by) => {
    const i = sites.findIndex((s) => s.id === selected)
    select(sites[(i + by + sites.length) % sites.length].id)
  }, [selected, select])

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape') { if (menu) closeMenu(); else if (selected) select(null) }
      if (e.code === 'KeyM' && !selected && !menu) game?.overview()
      if (!selected || menu || e.target.closest?.('input, textarea, video')) return
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
      if (e.code === 'KeyE') select(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, select, closeMenu, selected, menu, game])

  const free = game && !site && !menu
  const toggleMotion = () => { localStorage.setItem('motion', motion ? 'off' : 'on'); setMotion(!motion) }

  return (
    <div className={`app${site ? ' has-sheet' : ''}${touch ? ' is-touch' : ''}`}>
      <World lang={lang} paused={Boolean(site) || menu} sheet={selected} motion={motion} events={events} onReady={setGame} />

      <header className="title">
        <h1>Emrah Oztek</h1>
        <p>{t.role}</p>
      </header>

      <div className="tools">
        {mode === 'walk' && <button type="button" className="tool tool-view" onClick={() => { game.overview(); document.querySelector('.world canvas').focus({ preventScroll: true }) }}><Icon name="globe" /><span>{t.overview}</span></button>}
        <SoundButton t={t} />
        <button type="button" className="tool" aria-pressed={motion} onClick={toggleMotion} aria-label={motion ? t.motionOff : t.motionOn} title={motion ? t.motionOff : t.motionOn}><Icon name="motion" /></button>
        <button type="button" className="tool" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} aria-label={t.switchLang}>{t.switchCode}</button>
        <button type="button" className="tool tool-contact" onClick={() => select('contact')}>{t.contact}</button>
        <button type="button" className="tool tool-menu" onClick={() => setMenu(true)} aria-expanded={menu} aria-label={t.menu}><Icon name="menu" /><span>{t.menu}</span></button>
      </div>

      {socks.found > 0 && <p className="socks" aria-label={`${t.socks} : ${socks.found}/${socks.total}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2h7v11l5 4c2 2 0 5-3 5h-4L8 17z" fill="#ff4d3d" stroke="#1d1430" strokeWidth="2" strokeLinejoin="round" /><path d="M8 5.500h7M8 9h7" stroke="#fff1d6" strokeWidth="2" /></svg>{socks.found}/{socks.total}</p>}

      <p className={`toast${toast && !site && !menu ? ' is-shown' : ''}`} role="status">{toast ? t.toast[toast.id] : ''}</p>

      {free && (
        <div className="prompt">
          {mode === 'orbit' && (
            <div className="orbit">
              <p className="help">{t.orbit}</p>
              <button type="button" className="act" onClick={() => { game.action(); document.querySelector('.world canvas').focus({ preventScroll: true }) }}>{!touch && <kbd>E</kbd>}{t.explore}</button>
              {Object.keys(t.worlds).filter((id) => id !== world).map((id) => (
                <button key={id} type="button" className="act act-alt" onClick={() => game.visit(id)}><Icon name="globe" />{t.worlds[id]}</button>
              ))}
            </div>
          )}
          {mode === 'walk' && near && (
            <button key={near} type="button" className="act" onClick={() => game.action()}>
              {!touch && <kbd>E</kbd>}{near === 'ship' ? t.board : near === 'about' ? t.cabin : `${t.look} ${nameOf(sites.find((s) => s.id === near), lang)}`}
            </button>
          )}
          {help && !near && mode === 'walk' && (touch
            ? <p className="help">{t.touchMove}</p>
            : <p className="help"><span><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> {t.move}</span><span><kbd>{lang === 'fr' ? 'Espace' : 'Space'}</kbd> {t.jump}</span><span><kbd>{t.drag}</kbd> {t.turn}</span></p>)}
        </div>
      )}
      {free && touch && mode === 'walk' && <button type="button" className="jump" aria-label={t.jump} onPointerDown={() => game.jump()}><Icon name="jump" /></button>}

      {menu && <Menu lang={lang} selected={selected} onSelect={select} onClose={closeMenu} />}
      {site && <Sheet key={site.id} site={site} lang={lang} still={!motion} onClose={() => select(null)} onStep={step} />}
    </div>
  )
}
