/** Clavier (positions physiques : ZQSD et WASD marchent), souris et tactile, réunis en un seul état. */
export function createInput(canvas, { onTap, onAction }) {
  const keys = new Set()
  const state = { x: 0, y: 0, lookX: 0, lookY: 0, jump: false, active: false, stick: null }
  const pointers = new Map()
  const editing = (e) => e.target.closest?.('input, textarea, button, a, .sheet, .legend')

  const keydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return
    if (e.code === 'Space' || e.code === 'Enter') { if (editing(e)) return }
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault()
    if (e.repeat) return
    keys.add(e.code)
    if (e.code === 'Space') state.jump = true
    if (e.code === 'KeyE' || e.code === 'Enter') onAction()
  }
  const keyup = (e) => keys.delete(e.code)
  const blur = () => { keys.clear(); pointers.clear(); state.stick = null }

  const down = (e) => {
    canvas.setPointerCapture?.(e.pointerId)
    const touch = e.pointerType !== 'mouse'
    const kind = touch && e.clientX < window.innerWidth * 0.55 && !state.stick ? 'stick' : 'look'
    pointers.set(e.pointerId, { kind, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.timeStamp })
  }
  const move = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    if (p.kind === 'stick') {
      const dx = e.clientX - p.sx; const dy = e.clientY - p.sy; const d = Math.hypot(dx, dy)
      if (d > 8) { const k = Math.min(1, d / 56) / d; state.stick = { x: dx * k, y: -dy * k, sx: p.sx, sy: p.sy } }
    } else if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 5) {
      state.lookX += e.clientX - p.x
      state.lookY += e.clientY - p.y
    }
    p.x = e.clientX; p.y = e.clientY
  }
  const up = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    pointers.delete(e.pointerId)
    if (p.kind === 'stick') state.stick = null
    if (e.type === 'pointerup' && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 8 && e.timeStamp - p.t < 400) onTap(e.clientX, e.clientY)
  }

  const events = [[window, 'keydown', keydown], [window, 'keyup', keyup], [window, 'blur', blur], [canvas, 'pointerdown', down], [canvas, 'pointermove', move], [canvas, 'pointerup', up], [canvas, 'pointercancel', up]]
  events.forEach(([t, n, f]) => t.addEventListener(n, f))
  return {
    state,
    read() {
      const on = (...c) => (c.some((k) => keys.has(k)) ? 1 : 0)
      state.x = on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA') + (state.stick?.x ?? 0)
      state.y = on('ArrowUp', 'KeyW') - on('ArrowDown', 'KeyS') + (state.stick?.y ?? 0)
      state.active = Math.hypot(state.x, state.y) > 0.12
      return state
    },
    dispose: () => events.forEach(([t, n, f]) => t.removeEventListener(n, f)),
  }
}
