import { useEffect, useRef, useState } from 'react'
import { nameOf, sites, ui, units } from '../content.js'

/** Années affichées sur les panneaux de la planète : on y lit le parcours dans l'ordre. */
const years = Object.fromEntries(units.filter((u) => !['perso', 'essais'].includes(u.id)).map((u) => [u.id, u.dates]))
const namesIn = (lang) => ({ years, ...ui[lang].worlds, ...Object.fromEntries(sites.map((s) => [s.id, nameOf(s, lang)])) })

/** Place prise par la fiche : la caméra se recentre dans l'espace restant. */
function measure() {
  const sheet = document.querySelector('.sheet')
  if (!sheet) return { right: 0, bottom: 0 }
  return sheet.offsetWidth < window.innerWidth * 0.8 ? { right: sheet.offsetWidth, bottom: 0 } : { right: 0, bottom: sheet.offsetHeight }
}

/** Relie le jeu (Three.js, chargé après l'interface) à React. `events` : onNear, onOpen, onSock, onMode, onToast. */
export default function World({ lang, paused, sheet, motion, events, onReady }) {
  const canvas = useRef(null)
  const overlay = useRef(null)
  const live = useRef({ lang, motion, events })
  const [game, setGame] = useState(null)
  const [failed, setFailed] = useState(false)
  const t = ui[lang]

  useEffect(() => { live.current = { lang, motion, events } })

  useEffect(() => {
    let instance
    let cancelled = false
    const relay = (name) => (...args) => live.current.events[name](...args)
    import('../game/createGame.js').then(({ createGame }) => createGame({
      canvas: canvas.current,
      overlay: overlay.current,
      places: namesIn(live.current.lang),
      lines: () => ui[live.current.lang].astronaut,
      motion: () => live.current.motion,
      ...Object.fromEntries(['onNear', 'onOpen', 'onSock', 'onMode', 'onToast'].map((n) => [n, relay(n)])),
    })).then((made) => {
      if (cancelled) { made.dispose(); return }
      instance = made
      if (import.meta.env.DEV) window.__game = made
      setGame(made)
      onReady(made)
    }).catch((error) => {
      console.error(error)
      if (!cancelled) setFailed(true)
    })
    return () => { cancelled = true; instance?.dispose() }
  }, [onReady])

  useEffect(() => game?.setNames(namesIn(lang)), [game, lang])
  useEffect(() => {
    if (!game) return undefined
    const update = () => game.pause(paused, measure())
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [game, paused, sheet])

  return (
    <div className={`world${game ? ' is-ready' : ''}`}>
      <canvas ref={canvas} tabIndex={0} role="application" aria-label={t.game} />
      <div ref={overlay} className="overlay" aria-hidden="true" />
      {!game && <p className="world-status" role="status">{failed ? t.noWebgl : t.loading}</p>}
    </div>
  )
}
