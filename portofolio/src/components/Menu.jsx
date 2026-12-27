import { useEffect, useRef } from 'react'
import { nameOf, profile, sites, ui, units } from '../content.js'
import Icon from './Icon.jsx'

export default function Menu({ lang, selected, onSelect, onClose }) {
  const t = ui[lang]
  const close = useRef(null)
  useEffect(() => close.current.focus({ preventScroll: true }), [])
  return (
    <nav className="menu" aria-label={t.menu}>
      <div className="menu-head">
        <h2>{t.menu}</h2>
        <button ref={close} type="button" onClick={onClose} aria-label={t.close}><Icon name="close" /></button>
      </div>
      <p>{t.menuNote}</p>
      <ol>
        {units.map((u) => (
          <li key={u.id} style={{ '--unit': u.color }}>
            {sites.filter((s) => s.unit === u.id).map((s, i) => (
              <button key={s.id} type="button" aria-current={selected === s.id ? 'true' : undefined} onClick={() => onSelect(s.id)}>
                <span>{nameOf(s, lang)}</span>
                {i === 0 && u.dates && <span className="dates">{u.dates}</span>}
              </button>
            ))}
          </li>
        ))}
      </ol>
      <p className="menu-links">
        <a href={profile.github} target="_blank" rel="noreferrer"><Icon name="github" />GitHub</a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer"><Icon name="linkedin" />LinkedIn</a>
      </p>
    </nav>
  )
}
