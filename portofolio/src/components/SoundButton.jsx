import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

/** La musique ne se charge qu'à la demande. */
export default function SoundButton({ t }) {
  const audio = useRef(null)
  const [on, setOn] = useState(false)
  useEffect(() => () => audio.current?.pause(), [])

  function toggle() {
    if (!audio.current) {
      audio.current = new Audio('/media/space.mp3')
      audio.current.loop = true
      audio.current.volume = 0.35
    }
    if (on) audio.current.pause()
    else audio.current.play().catch(() => setOn(false))
    setOn(!on)
  }

  return (
    <button type="button" className="tool" aria-pressed={on} aria-label={on ? t.soundOff : t.soundOn} onClick={toggle}>
      <Icon name={on ? 'sound' : 'mute'} />
    </button>
  )
}
