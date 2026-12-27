import { useEffect, useRef } from 'react'
import { nameOf, ui, units } from '../content.js'
import ContactForm from './ContactForm.jsx'
import Icon from './Icon.jsx'

function Media({ media, name, t, still }) {
  const label = `${t.demo} ${name}`
  return (
    <div className="sheet-media">
      {media.video
        ? <video src={`/media/${media.video}`} poster={`/media/${media.poster}`} aria-label={label} autoPlay={!still} controls={still} loop muted playsInline preload="metadata" />
        : <img src={`/media/${media.poster}`} alt={label} />}
    </div>
  )
}

export default function Sheet({ site, lang, still, onClose, onStep }) {
  const t = ui[lang]
  const text = site[lang]
  const name = nameOf(site, lang)
  const heading = useRef(null)
  useEffect(() => heading.current.focus({ preventScroll: true }), [])

  return (
    <aside className="sheet" aria-labelledby="sheet-title" style={{ '--unit': units.find((u) => u.id === site.unit).color }}>
      <div className="sheet-top">
        <p><strong>{text.kind}</strong>{text.dates && <span>{text.dates}</span>}</p>
        <button type="button" onClick={() => onStep(-1)} aria-label={t.previous}><Icon name="left" /></button>
        <button type="button" onClick={() => onStep(1)} aria-label={t.next}><Icon name="right" /></button>
        <button type="button" onClick={onClose} aria-label={t.close}><Icon name="close" /></button>
      </div>

      <div className="sheet-body">
        <h2 id="sheet-title" ref={heading} tabIndex={-1}>{name}</h2>
        <p className="lead">{text.intro}</p>
        {site.media && <Media media={site.media} name={name} t={t} still={still} />}
        {text.text && <p>{text.text}</p>}
        {text.points.length > 0 && <ul className="points">{text.points.map((p) => <li key={p}>{p}</li>)}</ul>}
        {(site.stack.length > 0 || text.languages) && (
          <dl className="facts">
            {site.stack.length > 0 && <div><dt>{t.tools}</dt><dd>{site.stack.join(', ')}</dd></div>}
            {text.languages && <div><dt>{t.languages}</dt><dd>{text.languages}</dd></div>}
          </dl>
        )}
        {Object.keys(site.links).length > 0 && (
          <p className="links">
            {Object.entries(site.links).map(([kind, url]) => (
              <a key={kind} href={url} target="_blank" rel="noreferrer">{t[kind]}<Icon name="out" /></a>
            ))}
          </p>
        )}
        {site.id === 'contact' && <ContactForm t={t} />}
      </div>
    </aside>
  )
}
