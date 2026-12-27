import {
  BackSide, Color, CylinderGeometry, DirectionalLight, Fog, HemisphereLight, InstancedMesh, Matrix4, Mesh, PCFShadowMap, PerspectiveCamera,
  Quaternion, Raycaster, RingGeometry, DoubleSide, MeshBasicMaterial, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderer, BufferGeometry, BufferAttribute, Points, Group,
} from 'three'
import { createInput } from './input.js'
import { DEG, Planet, polar, seeded, standing } from './planets.js'
import { loadModels, spawn, within } from './toon.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const damp = (rate, dt) => 1 - Math.exp(-rate * dt)

/** Lieux du jeu. `site` renvoie à la fiche du même nom dans content.js. */
const PLACES = [
  // Planète Boulot : une boucle chronologique, du CPAS à la brasserie.
  { site: 'cpas', on: 'home', dir: polar(52, 72), solid: 2.4, size: 1.45, color: '#9db0ff' },
  { site: 'molengeek', model: 'mill', on: 'home', dir: polar(62, 144), solid: 2.7, size: 1.6, color: '#ff8fbf' },
  { site: 'demain', on: 'home', dir: polar(58, 214), solid: 2.9, size: 1.5, color: '#ff9d42' },
  { site: 'tweetz', on: 'home', dir: polar(58, 286), solid: 2.2, size: 1.5, color: '#5fdc9a' },
  { site: 'bbp', on: 'home', dir: polar(46, 0), solid: 4.4, size: 1.5, color: '#ffcf33' },
  { site: 'about', on: 'home', dir: polar(21, 250), solid: 3.1, size: 1.1, color: '#b9e832' },
  { site: 'leyline', on: 'moon', dir: polar(52, 20), solid: 2.5, size: 1.5, color: '#ff7a5c' },
  { site: 'fpl', on: 'moon', dir: polar(70, 165), solid: 3.2, size: 1.4, color: '#5fdc9a' },
  { site: 'onecrew', on: 'first', dir: polar(62, 40), solid: 2.6, size: 0.85, color: '#7fe0ff' },
  { site: 'memoria', on: 'first', dir: polar(66, 205), solid: 2, size: 0.95, color: '#ff8fbf' },
]
const LOOP = ['start', 'cpas', 'molengeek', 'demain', 'tweetz', 'bbp', 'start']
/** Angle d'arrivée au-dessus de chaque monde : tous ses lieux principaux sont en vue. */
const ARRIVE = { home: 22, moon: 92, first: 122 }
const START = polar(4, 0)
const PADS = { home: polar(27, 150), moon: polar(6, 180), first: polar(5, 0) }
/** Point d'où partent les chemins d'un monde. */
const hub = (id) => (id === 'home' ? START : PADS[id])
const SOCKS = [['home', polar(104, 40)], ['home', polar(140, 220)], ['moon', polar(112, 80)], ['moon', polar(150, 250)], ['first', polar(135, 110)]]

/** Colonne de lumière : elle signale un lieu de loin et s'efface quand on arrive. */
function createBeam(color, radius) {
  const geometry = new CylinderGeometry(radius * 1.25, radius * 0.95, 13, 32, 1, true).translate(0, 6.5, 0)
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { color: { value: new Color(color) }, power: { value: 0.4 } },
    vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 color; uniform float power; varying float h; void main(){ gl_FragColor=vec4(color, power*pow(1.-h,1.8));\n#include <colorspace_fragment>\n}',
  })
  return new Mesh(geometry, material)
}

function createSky() {
  const group = new Group()
  group.add(new Mesh(new SphereGeometry(400, 32, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d;
      float n(vec3 p){ return sin(p.x*3.1+sin(p.y*2.3)*1.4)*sin(p.y*2.7+sin(p.z*3.3)*1.2)*sin(p.z*2.9+sin(p.x*2.1)); }
      void main(){ vec3 p=normalize(d); float a=n(p*1.3)+.45*n(p*3.1+2.); 
        vec3 c=mix(vec3(.045,.022,.13),vec3(.15,.05,.33),smoothstep(-.5,.6,a)); c=mix(c,vec3(.55,.09,.42),smoothstep(.22,.85,a)*.75); c=mix(c,vec3(.05,.30,.42),smoothstep(.3,.95,-a)*.7);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })))
  const n = 900; const rnd = seeded(5); const pos = new Float32Array(n * 3); const size = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const z = rnd() * 2 - 1; const a = rnd() * 6.283; const r = Math.sqrt(1 - z * z)
    pos.set([r * Math.cos(a) * 380, z * 380, r * Math.sin(a) * 380], i * 3); size[i] = 5 + rnd() ** 4 * 17
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('size', new BufferAttribute(size, 1))
  group.add(new Points(g, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'attribute float size; uniform float t; varying float b; void main(){ b=.65+.35*sin(t*1.7+position.x); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=size*1.4; }',
    // Étoiles à quatre branches, dessinées.
    fragmentShader: 'varying float b; void main(){ vec2 p=abs(gl_PointCoord-.5)*2.; float s=1.-smoothstep(.55,.8,pow(p.x,.55)+pow(p.y,.55)); gl_FragColor=vec4(1.,.95,.82,s*b); }',
  })))
  // Une grosse planète à anneaux au loin.
  const far = new Mesh(new SphereGeometry(34, 40, 24), new MeshBasicMaterial({ color: '#ff7a5c', fog: false }))
  far.position.set(-190, 95, -210)
  const band = new Mesh(new SphereGeometry(34.3, 40, 24, 0, Math.PI * 2, 1.2, 0.35), new MeshBasicMaterial({ color: '#ffb26b', fog: false }))
  const ring = new Mesh(new RingGeometry(43, 62, 64), new MeshBasicMaterial({ color: '#ffd98f', side: DoubleSide, transparent: true, opacity: 0.85, fog: false }))
  ring.rotation.set(1.25, 0.35, 0)
  far.add(band, ring)
  group.add(far)
  return group
}

export async function createGame({ canvas, overlay, places: names, lines, motion, onNear, onOpen, onSock, onMode, onToast }) {
  const models = await loadModels('/media/monde.glb')
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  scene.fog = new Fog('#2a1259', 60, 210)
  const camera = new PerspectiveCamera(52, 1, 0.1, 900)
  const sky = createSky()
  scene.add(sky)
  const sun = new DirectionalLight('#fff0d6', 2.7)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.05
  scene.add(sun, sun.target, new HemisphereLight('#d3c2ff', '#93507d', 1.65))

  // --- Mondes ----------------------------------------------------------------
  const clearOf = (id) => [...PLACES.filter((p) => p.on === id).map((p) => ({ dir: p.dir, r: p.solid + 0.7 })), { dir: PADS[id], r: 2.6 }]
  const at = (id) => (id === 'start' ? START : PLACES.find((p) => p.site === id).dir)
  const worlds = {
    home: new Planet({
      id: 'home', radius: 22, center: [0, 0, 0], seed: 11, bumps: 1.5, detail: small ? 54 : 78, clear: [...clearOf('home'), { dir: START, r: 1.5 }],
      palette: ['#ff7547', '#ff9d42', '#17b8a6', '#ffe0a3'], paths: [...LOOP.slice(1).map((id, i) => [at(LOOP[i]), at(id)]), [START, PADS.home], [START, at('about')]],
    }),
    moon: new Planet({
      id: 'moon', radius: 13, center: [22, 40, -74], seed: 23, bumps: 1.0, detail: small ? 36 : 48, clear: clearOf('moon'),
      palette: ['#39c7d6', '#2ba3c9', '#c46bff', '#f3f0c9'], paths: PLACES.filter((p) => p.on === 'moon').map((p) => [PADS.moon, p.dir]),
    }),
    first: new Planet({
      id: 'first', radius: 8, center: [-68, 34, 60], seed: 31, bumps: 0.6, detail: small ? 28 : 36, clear: clearOf('first'),
      palette: ['#ffb52e', '#ffcf4a', '#ff7fb0', '#fff3cf'], paths: PLACES.filter((p) => p.on === 'first').map((p) => [PADS.first, p.dir]),
    }),
  }
  const all = Object.values(worlds)
  scene.add(...all.map((w) => w.group))

  const bouncy = []
  const solids = { home: [], moon: [], first: [] }
  const eyes = []
  const plant = (id, name, count, seed, options, solid) => {
    const { spots } = worlds[id].scatter(models, name, Math.round(count * (small ? 0.7 : 1)), seed, options)
    if (solid) for (const s of spots) solids[id].push({ dir: s.dir, r: solid * s.scale })
    return spots
  }
  for (const [id, k] of [['home', 1.15], ['moon', 0.42], ['first', 0.14]]) {
    plant(id, 'tuft', 230 * k, 101, { scale: [0.8, 1.6], margin: 0.3 })
    plant(id, 'rock', 30 * k, 102, { scale: [0.6, 1.6], sink: 0.15, margin: 1.5 }, 0.75)
    plant(id, 'tentacle', 30 * k, 103, { scale: [0.7, 1.25], margin: 2.6 }, 0.45)
    bouncy.push(...plant(id, 'mushroom', 34 * k, 104, { scale: [0.8, 1.7], margin: 1.6 }).map((s) => ({ ...s, id, squash: 0 })))
    eyes.push(...plant(id, 'eyeplant', 34 * k, 105, { scale: [0.7, 1.4], margin: 0.9 }, 0.3).map((s) => ({ ...s, id, blink: Math.random() * 6 })))
  }
  // Les yeux des plantes : des instances réorientées à chaque image vers le joueur.
  const eyeMeshes = []
  models.eyeplant.updateMatrixWorld(true)
  models.eyeplant.traverse((o) => {
    if (!o.isMesh || !within(o, 'eyeplant_eye')) return
    const inst = new InstancedMesh(o.geometry, o.material, eyes.length)
    inst.frustumCulled = false
    scene.add(inst)
    eyeMeshes.push({ inst, local: o.matrixWorld.clone() })
  })
  for (const e of eyes) {
    e.world = e.dir.clone().multiplyScalar(e.position.length() + 1.38 * e.scale).add(worlds[e.id].center)
    e.look = new Quaternion().copy(e.quaternion)
  }

  // --- Lieux -------------------------------------------------------------------
  const place = (id, object, dir, forward) => {
    const w = worlds[id]
    object.position.copy(dir).multiplyScalar(w.ground(dir))
    standing(dir, forward, object.quaternion)
    w.group.add(object)
  }
  const tag = (className, text = '') => {
    const el = document.createElement('div')
    el.className = className
    el.textContent = text
    overlay.append(el)
    return el
  }
  const spots = PLACES.map((p) => {
    const { object, parts } = spawn(models, p.model ?? p.site)
    const home = hub(p.on)
    place(p.on, object, p.dir, home.clone().sub(p.dir))
    solids[p.on].push({ dir: p.dir, r: p.solid })
    object.scale.setScalar(p.size)
    const beam = createBeam(p.color, p.solid)
    place(p.on, beam, p.dir, home.clone().sub(p.dir))
    const label = tag('sign', names[p.site])
    label.dataset.year = names.years[p.site] ?? ''
    label.style.setProperty('--unit', p.color)
    label.addEventListener('click', () => { if (mode === 'orbit' && !paused) onOpen(p.site) })
    return { ...p, base: object.quaternion.clone(), object, parts, label, beam, grow: 1, top: new Vector3() }
  })
  for (const id of Object.keys(PADS)) place(id, spawn(models, 'pad').object, PADS[id], (id === 'home' ? START : polar(90, 0)).clone().sub(PADS[id]))

  const socks = SOCKS.map(([on, dir]) => {
    const { object } = spawn(models, 'sock')
    place(on, object, dir, polar(90, 60))
    object.scale.setScalar(1.25)
    return { on, dir, object, base: object.position.clone(), taken: 0 }
  })

  const astro = spawn(models, 'astro')
  astro.object.scale.setScalar(1.15)
  const sat = spawn(models, 'sat')
  scene.add(astro.object, sat.object)
  const bubble = tag('bubble')
  const markers = all.map((w) => {
    const el = tag('marker')
    el.addEventListener('click', () => { flight.goal = w.id })
    return el
  })
  const mail = tag('sign sign-mail')
  mail.addEventListener('click', () => { if (!paused) onOpen('contact') })
  const stick = tag('stick')
  stick.append(document.createElement('i'))

  // --- Joueur ---------------------------------------------------------------------
  const hero = spawn(models, 'alien')
  hero.object.scale.setScalar(0.92)
  const ship = spawn(models, 'ufo')
  scene.add(hero.object, ship.object)
  const player = { on: 'home', dir: START.clone(), forward: polar(90, 0), h: 0, vh: 0, step: 0, speed: 0, idle: 0, air: 0, target: null }
  const view = { forward: polar(90, 24), pitch: 0.36, position: new Vector3(), look: new Vector3(), up: new Vector3(0, 1, 0), fov: 52, ready: false }
  const parked = { on: 'home', dir: PADS.home.clone() }
  const flight = { position: new Vector3(), d: new Vector3(), u: new Vector3(), time: 0, bank: 0, from: null, goal: null, land: null }
  // Vue d'ensemble : la caméra tourne autour d'un monde, `az` et `el` en degrés.
  const orbit = { on: 'home', az: 22, el: 58, idle: 0 }
  let settle = 1
  const satAt = new Vector3()
  let satSize = 22
  let mode = 'orbit'
  let near = null
  let paused = false

  const parkShip = () => {
    const w = worlds[parked.on]
    ship.object.position.copy(parked.dir).multiplyScalar(w.ground(parked.dir) + 0.95).add(w.center)
    standing(parked.dir, polar(90, 40), ship.object.quaternion)
  }
  parkShip()

  // --- Poussières et vapeur ----------------------------------------------------------
  const puffs = Array.from({ length: 48 }, () => ({ life: 0, max: 1, p: new Vector3(), v: new Vector3(), s: 1 }))
  const puffMesh = new InstancedMesh(new SphereGeometry(1, 10, 7), new MeshBasicMaterial({ color: '#fff3dc' }), puffs.length)
  puffMesh.frustumCulled = false
  scene.add(puffMesh)
  let puffAt = 0
  const puff = (p, v, s, max) => { const q = puffs[puffAt++ % puffs.length]; q.p.copy(p); q.v.copy(v); q.s = s; q.max = q.life = max }

  // --- Actions ------------------------------------------------------------------------
  function action() {
    if (paused) return
    if (mode === 'orbit') { explore(); return }
    if (mode === 'walk' && near) {
      if (near === 'ship') takeOff()
      else onOpen(near)
    } else if (mode === 'fly' && flight.time > 1.2) {
      const w = nearest(flight.position)
      if (flight.position.distanceTo(w.center) < w.radius + 16) touchDown(w)
    }
  }
  function enterOrbit(id = mode === 'walk' ? player.on : orbit.on) {
    if (mode === 'fly') return
    if (mode === 'walk') {
      const d = player.dir
      orbit.az = Math.atan2(d.x, d.z) / DEG
      orbit.el = clamp(Math.acos(clamp(d.y, -1, 1)) / DEG + 20, 58, 110)
    }
    if (id !== (mode === 'walk' ? player.on : orbit.on)) { orbit.az = ARRIVE[id]; orbit.el = 58 }
    orbit.on = id
    orbit.idle = 0
    mode = 'orbit'
    near = null
    settle = motion() ? 0 : 1
    if (!motion()) view.ready = false
    onNear(null)
    onMode(mode, id)
  }
  /** Descend à pied, là où se trouve le touriste ou à l'endroit indiqué. */
  function explore(dir) {
    if (parked.on !== orbit.on) { parked.on = orbit.on; parked.dir.copy(PADS[orbit.on]); parkShip() }
    if (player.on !== orbit.on || dir) {
      player.on = orbit.on
      const w = worlds[player.on]
      player.dir.copy(dir ?? v1.copy(PADS[w.id]).addScaledVector(polar(90, 120), 3.4 / w.radius).normalize())
      player.h = 4; player.vh = 0
    }
    player.target = null
    if (dir) view.forward.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize()
    land()
    onToast(player.on)
  }
  function land() {
    settle = mode === 'orbit' && motion() ? 0 : 1
    if (settle) view.ready = false
    mode = 'walk'
    onMode(mode)
  }
  function takeOff() {
    mode = 'fly'
    near = null
    onNear(null)
    onMode(mode)
    const w = worlds[player.on]
    flight.from = player.on
    flight.goal = { home: 'moon', moon: 'first', first: 'home' }[player.on]
    flight.position.copy(ship.object.position)
    flight.u.copy(parked.dir)
    flight.d.copy(worlds[flight.goal].center).sub(w.center).addScaledVector(flight.u, -worlds[flight.goal].center.clone().sub(w.center).dot(flight.u)).normalize()
    flight.time = 0
    flight.land = null
    hero.object.visible = false
    for (let i = 0; i < 14; i++) puff(ship.object.position, new Vector3().randomDirection().multiplyScalar(4), 0.5, 0.9)
  }
  function nearest(p) {
    let best = null; let gap = Infinity
    for (const w of all) { const d = p.distanceTo(w.center) - w.radius; if (d < gap) { gap = d; best = w } }
    return best
  }
  function touchDown(w) {
    const dir = flight.position.clone().sub(w.center).normalize()
    // On choisit l'aire d'atterrissage si elle est proche ou si le sol est encombré.
    const blocked = solids[w.id].some((s) => s.dir.angleTo(dir) * w.radius < s.r + 2.6)
    if (blocked || PADS[w.id].angleTo(dir) < 1.1) dir.copy(PADS[w.id])
    flight.land = { w, dir, t: 0, p: flight.position.clone(), q: ship.object.quaternion.clone() }
  }
  function leaveShip({ w, dir }) {
    mode = 'walk'
    parked.on = player.on = w.id
    parked.dir.copy(dir)
    parkShip()
    const side = new Vector3().crossVectors(dir, view.forward).normalize()
    player.dir.copy(dir).addScaledVector(side, 2.9 / w.radius).normalize()
    player.forward.copy(side)
    player.h = 0.6; player.vh = 3
    player.target = null
    hero.object.visible = true
    onMode(mode)
    onToast(w.id)
  }

  const ray = new Raycaster()
  function tap(x, y) {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera)
    if (fly.active && ray.ray.distanceToPoint(astro.object.position) < 1.7 && !buried(astro.object.position)) { fly.panic = 1.6; say(); return }
    if (paused) return
    if (mode !== 'fly' && ray.ray.distanceToPoint(sat.object.position) < 2.4 && !buried(sat.object.position)) { onOpen('contact'); return }
    if (mode === 'orbit') { tapOrbit(); return }
    if (mode !== 'walk') return
    for (const s of spots) if (s.on === player.on && ray.ray.distanceToPoint(s.top) < s.solid + 0.6) {
      if (near === s.site) { onOpen(s.site); return }
    }
    if (near === 'ship' && ray.ray.distanceToPoint(ship.object.position) < 1.6) { action(); return }
    const w = worlds[player.on]
    const oc = ray.ray.origin.clone().sub(w.center)
    const b = oc.dot(ray.ray.direction); const c = oc.lengthSq() - w.radius * w.radius; const disc = b * b - c
    if (disc > 0) { player.target = oc.addScaledVector(ray.ray.direction, -b - Math.sqrt(disc)).normalize(); player.stuck = 0 }
  }
  /** Vrai si un monde cache ce point au curseur. */
  const buried = (p) => all.some((w) => { const g = hit(w); return g && g.multiplyScalar(w.radius).add(w.center).distanceTo(camera.position) < p.distanceTo(camera.position) })
  const hit = (w) => {
    const oc = ray.ray.origin.clone().sub(w.center)
    const b = oc.dot(ray.ray.direction); const disc = b * b - oc.lengthSq() + (w.radius + 0.6) ** 2
    return disc > 0 && b < 0 ? oc.addScaledVector(ray.ray.direction, -b - Math.sqrt(disc)).normalize() : null
  }
  const facing = (s) => v4.copy(camera.position).sub(worlds[s.on].center).normalize().dot(s.dir)
  function tapOrbit() {
    let best = null; let gap = 1
    for (const s of spots) {
      if (s.on !== orbit.on || facing(s) < 0.1) continue
      const g = ray.ray.distanceToPoint(s.top) / (s.solid * 1.35)
      if (g < gap) { gap = g; best = s }
    }
    if (best) { onOpen(best.site); return }
    const ground = hit(worlds[orbit.on])
    if (ground) {
      const w = worlds[orbit.on]
      const wall = solids[w.id].find((s) => s.dir.angleTo(ground) * w.radius < s.r + 0.5)
      explore(wall ? undefined : ground)
      return
    }
    const other = all.find((w) => w.id !== orbit.on && ray.ray.distanceToPoint(w.center) < w.radius + 2)
    if (other) enterOrbit(other.id)
  }
  const input = createInput(canvas, { onTap: tap, onAction: action })

  // --- L'astronaute perdu : il retraverse l'écran sans jamais atteindre sa destination ----
  const fly = { active: false, wait: 3.5, t: 0, span: 10, a: new Vector3(), b: new Vector3(), arc: 0, face: new Quaternion(), side: 1, turn: 0, panic: 0, count: 0, line: 0 }
  function say() { bubble.textContent = lines()[fly.line++ % lines().length] }
  function launchAstro() {
    const side = fly.count % 2 ? -1 : 1
    const close = motion() && fly.count % 3 === 2
    const depth = close ? 6 : 13 + Math.random() * 4
    // Trajet calculé dans le cadre : il entre par un bord et sort par l'autre, quel que soit l'écran.
    const onScreen = (target, x, y) => target.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(depth).add(camera.position)
    const reach = 1 + 2.4 / (depth * 0.49 * camera.aspect)
    onScreen(fly.a, -side * reach, 0.12 + Math.random() * 0.2)
    onScreen(fly.b, side * reach, 0.2 + Math.random() * 0.2)
    Object.assign(fly, { active: true, t: 0, span: close ? 8 : 13, arc: depth * 0.05, side })
    fly.face.copy(camera.quaternion)
    fly.count++
    say()
  }

  // --- Vecteurs de travail --------------------------------------------------------------
  const v1 = new Vector3(); const v2 = new Vector3(); const v3 = new Vector3(); const v4 = new Vector3(); const right = new Vector3()
  const q1 = new Quaternion(); const m1 = new Matrix4(); const m2 = new Matrix4(); const one = new Vector3()
  const heroAt = new Vector3()

  function circle(dt, i) {
    const w = worlds[orbit.on]
    orbit.idle = i.lookX || i.lookY || i.active || paused ? 0 : orbit.idle + dt
    if (!paused) {
      orbit.az += -i.lookX * 0.28 + i.x * dt * 70
      orbit.el = clamp(orbit.el - i.lookY * 0.22 - i.y * dt * 55, 22, 158)
      if (motion() && orbit.idle > 2.5) orbit.az += dt * 5 * Math.min(1, orbit.idle - 2.5)
    }
    animateHero(dt)
    const dir = polar(orbit.el, orbit.az)
    const wide = Math.max(1, 0.74 / camera.aspect)
    v2.copy(w.center).addScaledVector(dir, (w.radius + 5) * 2.6 * wide)
    v3.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize()
    moveCamera(dt, v2, v1.copy(w.center).addScaledVector(v3, w.radius * 0.3 * (dir.y > 0 ? 1 : 1 + dir.y)), v3, 52)
  }

  function walk(dt, i) {
    const w = worlds[player.on]
    const up = player.dir
    view.forward.addScaledVector(up, -view.forward.dot(up)).normalize()
    view.forward.applyAxisAngle(up, -i.lookX * 0.0055)
    view.pitch = clamp(view.pitch + i.lookY * 0.004, 0.08, 1.05)
    right.crossVectors(view.forward, up)

    let wish = 0
    if (paused) player.target = null
    else if (i.active) {
      player.target = null
      wish = Math.min(1, Math.hypot(i.x, i.y))
      v1.copy(view.forward).multiplyScalar(i.y).addScaledVector(right, i.x).normalize()
      if (i.y > -0.3) view.forward.applyAxisAngle(up, -i.x * dt * 1.15) // la caméra accompagne le virage
    } else if (player.target) {
      const left = player.target.angleTo(up) * w.radius
      if (left < 0.4) player.target = null
      else { wish = Math.min(1, left / 1.5); v1.copy(player.target).addScaledVector(up, -player.target.dot(up)).normalize() }
    }
    player.speed += (wish * 7.4 - player.speed) * damp(wish ? 9 : 12, dt)
    if (wish) {
      const turn = damp(11, dt)
      player.forward.addScaledVector(up, -player.forward.dot(up))
      if (player.forward.dot(v1) < -0.95) player.forward.addScaledVector(right, 0.2)
      player.forward.lerp(v1, turn).normalize()
    }
    if (player.speed > 0.05) {
      v2.copy(wish ? v1 : player.forward)
      up.addScaledVector(v2, player.speed * dt / w.radius).normalize()
      const before = up.clone()
      for (const s of solids[player.on]) {
        const gap = s.r + 0.42 - s.dir.angleTo(up) * w.radius
        if (gap > 0 && player.h < 2.4) up.addScaledVector(v3.copy(up).addScaledVector(s.dir, -up.dot(s.dir)).normalize(), gap / w.radius).normalize()
      }
      if (player.target && before.angleTo(up) > 0.0001 && (player.stuck = (player.stuck ?? 0) + dt) > 0.7) { player.target = null; player.stuck = 0 }
    }
    player.forward.addScaledVector(up, -player.forward.dot(up)).normalize()

    // Saut, gravité faible, champignons trampolines.
    const g = player.on === 'home' ? 17 : 8.5
    if (i.jump && player.h < 0.02 && !paused) { player.vh = player.on === 'home' ? 7.6 : 6.8; player.air = 0 }
    if (player.h > 0 || player.vh > 0) {
      player.vh -= g * dt
      player.h += player.vh * dt
      player.air += dt
      if (player.h <= 0) {
        player.h = player.vh = 0
        if (player.air > 0.3) for (let k = 0; k < 6; k++) puff(heroAt, v3.randomDirection().multiplyScalar(1.6).addScaledVector(up, 0.6), 0.16, 0.45)
        player.air = 0
      }
    }
    for (const b of bouncy) {
      if (b.id !== player.on || b.dir.angleTo(up) * w.radius > 0.75 * b.scale + 0.15) continue
      if (player.vh <= 0 && player.h < 1.05 * b.scale) { player.vh = player.on === 'home' ? 12.5 : 10; player.h = Math.max(player.h, 0.03); player.air = 0; for (let k = 0; k < 8; k++) puff(heroAt, v3.randomDirection().multiplyScalar(2.4), 0.2, 0.5) }
    }

    heroAt.copy(up).multiplyScalar(w.ground(up) + player.h).add(w.center)
    hero.object.position.copy(heroAt)
    standing(up, player.forward, hero.object.quaternion)
    animateHero(dt)

    // Proximité
    let found = null
    for (const s of spots) if (s.on === player.on && s.dir.angleTo(up) * w.radius < s.solid + 2.4) found = s.site
    if (!found && parked.on === player.on && parked.dir.angleTo(up) * w.radius < 3.9) found = 'ship'
    if (found !== near) { near = found; onNear(found) }
    for (const s of socks) if (!s.taken && s.on === player.on && s.dir.angleTo(up) * w.radius < 1.3 && player.h < 2.2) { s.taken = 1; onSock(socks.filter((k) => k.taken).length, socks.length); for (let k = 0; k < 10; k++) puff(heroAt, v3.randomDirection().multiplyScalar(3), 0.18, 0.6) }

    // Caméra : derrière, un peu au-dessus, jamais sous le relief.
    v1.copy(heroAt).addScaledVector(up, 1.45)
    const back = paused ? 8.6 : near && near !== 'ship' ? 11.5 : 8.6
    v2.copy(v1).addScaledVector(view.forward, -Math.cos(view.pitch) * back).addScaledVector(up, Math.sin(view.pitch) * back)
    v3.copy(v2).sub(w.center)
    const floor = w.ground(v3.clone().normalize()) + 0.7
    if (v3.length() < floor) v2.copy(v3.setLength(floor)).add(w.center)
    moveCamera(dt, v2, v1, up, 52)
  }

  function animateHero(dt) {
    const { body, head, armL, armR, legL, legR } = hero.parts
    const run = Math.min(1, player.speed / 7)
    player.step += dt * (3 + player.speed * 1.65)
    const s = Math.sin(player.step)
    const air = player.h > 0.05
    const t = clock
    const legs = air ? 0.7 : s * 0.95 * run
    legL.rotation.x = air ? -0.9 : legs; legR.rotation.x = air ? 0.5 : -legs
    // Une main sur l'appareil photo, l'autre qui brasse l'air.
    player.idle = run > 0.05 || air ? 0 : player.idle + dt
    const shoot = player.idle > 2 && near && near !== 'ship' && player.idle % 4.5 < 1.1
    const lift = shoot ? -1.5 : -s * 1.05 * run
    armL.rotation.set(air ? -2.6 : lift, 0, air ? -0.5 + Math.sin(t * 26) * 0.4 : shoot ? 0.45 : -0.12 - run * 0.25)
    armR.rotation.set(air ? -2.6 : shoot ? -1.5 : s * 1.05 * run, 0, air ? 0.5 + Math.sin(t * 26 + 1) * 0.4 : shoot ? -0.45 : 0.12 + run * 0.25)
    if (shoot && player.idle % 4.5 > 0.85 && player.idle % 4.5 - dt <= 0.85) { v3.copy(heroAt).addScaledVector(player.dir, 0.9).addScaledVector(player.forward, 0.7); puff(v3, one.set(0, 0, 0), 0.55, 0.16) }
    hero.object.children[0].position.y = Math.abs(Math.cos(player.step)) * 0.11 * run + (run < 0.05 ? Math.sin(t * 2.2) * 0.018 : 0)
    hero.object.children[0].rotation.set(run * 0.14, 0, s * 0.07 * run)
    body.rotation.y = s * 0.13 * run
    head.rotation.set(-run * 0.1 + Math.sin(t * 1.4) * 0.05, run > 0.1 ? 0 : Math.sin(t * 0.7) * 0.55 * (shoot ? 0 : 1), -s * 0.13 * run)
    if (run > 0.6 && !air && Math.abs(s) > 0.97) puff(heroAt, v3.copy(player.forward).multiplyScalar(-1.2).addScaledVector(player.dir, 0.7), 0.11, 0.4)
  }

  function pilot(dt, i) {
    flight.time += dt
    if (flight.land) {
      const l = flight.land
      l.t = Math.min(1, l.t + dt / 1.5)
      const k = l.t * l.t * (3 - 2 * l.t)
      v1.copy(l.dir).multiplyScalar(l.w.ground(l.dir) + 0.95 + Math.sin(k * Math.PI) * 2.2).add(l.w.center)
      ship.object.position.lerpVectors(l.p, v1, k)
      standing(l.dir, polar(90, 40), q1)
      ship.object.quaternion.slerpQuaternions(l.q, q1, k)
      view.forward.addScaledVector(l.dir, -view.forward.dot(l.dir) * damp(4, dt)).normalize()
      v2.copy(ship.object.position).addScaledVector(view.forward, -9).addScaledVector(l.dir, 5)
      moveCamera(dt, v2, ship.object.position, l.dir, 52)
      if (l.t === 1) { for (let k2 = 0; k2 < 14; k2++) puff(ship.object.position, v3.randomDirection().multiplyScalar(3.6), 0.42, 0.7); leaveShip(l) }
      return
    }
    const rise = clamp(flight.time / 1.3, 0, 1)
    const goal = worlds[flight.goal]
    if (rise < 1) flight.position.addScaledVector(flight.u, dt * (3 + rise * 9))
    else {
      const steer = i.active && !paused
      right.crossVectors(flight.d, flight.u).normalize()
      if (steer) {
        flight.d.applyAxisAngle(flight.u, -i.x * dt * 1.5)
        flight.d.applyAxisAngle(right, i.y * dt * 1.2)
        let best = -1
        for (const w of all) {
          const aim = v1.copy(w.center).sub(flight.position).normalize().dot(flight.d)
          if (aim > best && (w.id !== flight.from || flight.time > 6)) { best = aim; flight.goal = w.id }
        }
      } else {
        // Pilote automatique : sans toucher aux commandes, on arrive quand même.
        v1.copy(goal.center).sub(flight.position).normalize()
        flight.d.lerp(v1, damp(1.1, dt)).normalize()
      }
      if (flight.position.length() > 135) flight.d.lerp(v1.copy(flight.position).negate().normalize(), damp(2.5, dt)).normalize()
      flight.u.addScaledVector(flight.d, -flight.u.dot(flight.d)).normalize()
      const w = nearest(flight.position)
      const gap = flight.position.distanceTo(w.center) - w.radius
      v1.copy(flight.position).sub(w.center).normalize()
      if (gap < 14) { flight.u.lerp(v2.copy(v1).addScaledVector(flight.d, -v1.dot(flight.d)).normalize(), damp(1.6, dt)).normalize() }
      const boost = clamp((flight.time - 1.3) / 1.5, 0.25, 1)
      flight.position.addScaledVector(flight.d, dt * 21 * boost)
      if (gap < 5.5) {
        const coming = flight.d.dot(v1) < 0
        if (flight.time > 3.2 && (coming || gap < 3) && (w.id !== flight.from || flight.time > 6)) touchDown(w)
        else {
          flight.position.addScaledVector(v1, (5.5 - gap) * damp(6, dt))
          if (coming) flight.d.addScaledVector(v1, -flight.d.dot(v1) * damp(5, dt)).normalize()
        }
      }
      flight.bank += ((steer ? -i.x * 0.55 : 0) - flight.bank) * damp(4, dt)
      if (Math.random() < dt * 22) puff(v1.copy(flight.position).addScaledVector(flight.d, -1.5).addScaledVector(flight.u, -0.2), v2.copy(flight.d).multiplyScalar(9), 0.17, 0.42)
    }
    right.crossVectors(flight.d, flight.u).normalize()
    ship.object.position.copy(flight.position).addScaledVector(flight.u, Math.sin(clock * 5) * 0.09)
    m1.makeBasis(v1.copy(right).negate(), flight.u, flight.d)
    q1.setFromRotationMatrix(m1).multiply(new Quaternion().setFromAxisAngle(one.set(0, 0, 1), -flight.bank))
    ship.object.quaternion.slerp(q1, damp(7, dt))
    view.forward.lerp(flight.d, damp(4.5, dt)).normalize()
    v2.copy(flight.position).addScaledVector(view.forward, -9.5).addScaledVector(flight.u, 3.3)
    moveCamera(dt, v2, v3.copy(flight.position).addScaledVector(flight.d, 3).addScaledVector(flight.u, 0.8), flight.u, motion() && rise === 1 ? 62 : 54)
  }

  function moveCamera(dt, position, look, up, fov) {
    if (!view.ready) { view.position.copy(position); view.look.copy(look); view.up.copy(up); view.ready = true }
    settle = Math.min(1, settle + dt / 1.8) // départ en douceur entre la vue d'ensemble et le sol
    const ease = 0.22 + 0.78 * settle * settle
    view.position.lerp(position, damp((mode === 'fly' ? 6 : 8) * ease, dt))
    view.look.lerp(look, damp(11 * ease, dt))
    view.up.lerp(up, damp(8 * ease, dt)).normalize()
    view.fov += (fov + (camera.aspect < 0.8 ? 12 : 0) - view.fov) * damp(3, dt)
    camera.position.copy(view.position)
    camera.up.copy(view.up)
    camera.lookAt(view.look)
    camera.fov = view.fov
  }

  // --- La vie du monde ----------------------------------------------------------------------
  function animateWorld(dt) {
    const t = clock
    const target = mode === 'fly' ? ship.object.position : heroAt
    for (const s of spots) {
      const p = s.parts
      s.top.copy(s.dir).multiplyScalar(worlds[s.on].ground(s.dir) + 2.2 * s.size * s.grow).add(worlds[s.on].center)
      s.grow += ((mode === 'orbit' && s.on === orbit.on ? 1.3 : 1) - s.grow) * damp(4, dt)
      s.object.scale.setScalar(s.size * s.grow)
      // Vus de l'espace, les monuments se tournent vers le visiteur.
      if (mode === 'orbit' && s.on === orbit.on) standing(s.dir, v4.copy(camera.position).sub(worlds[s.on].center).normalize(), q1)
      else q1.copy(s.base)
      s.object.quaternion.slerp(q1, damp(5, dt))
      const away = target.distanceTo(s.top)
      s.beam.material.uniforms.power.value = mode === 'orbit' ? 0.5 : clamp((away - 9) / 16, 0, 1) * 0.45
      if (s.site === 'bbp') {
        const hop = Math.max(0, Math.sin(t * 5.5)) * (Math.sin(t * 0.9) > 0 ? 1 : 0.15)
        p.lid.position.y = 1.6 + hop * 0.42; p.lid.rotation.z = hop * 0.28
        p.duck.position.y = 1.5 + Math.sin(t * 2.1) * 0.07; p.duck.rotation.set(Math.sin(t * 1.7) * 0.12, Math.sin(t * 0.5) * 1.4, Math.sin(t * 2.3) * 0.12)
        if (s.on === player.on && Math.random() < dt * (hop > 0.3 ? 8 : 1)) puff(s.object.localToWorld(v1.set(-0.8, 1.75, 0.95)), v2.copy(s.dir).multiplyScalar(1.5).add(v3.randomDirection().multiplyScalar(0.5)), 0.3, 1.3)
      } else if (s.site === 'molengeek') {
        p.sails.rotation.z = t * (near === s.site ? 5 : 1.3)
        s.object.children[0].rotation.z = Math.sin(t * 1.6) * 0.025
        v1.copy(target); s.object.worldToLocal(v1)
        p.pupils.position.x = 0.15 + clamp(v1.x * 0.03, -0.13, 0.13); p.pupils.position.y = 2.25 + clamp((v1.y - 1) * 0.02, -0.1, 0.1)
      } else if (s.site === 'cpas') {
        p.drawerA.position.z = Math.max(0, Math.sin(t * 1.5)) ** 3 * 0.55; p.drawerB.position.z = Math.max(0, Math.sin(t * 1.5 + 2.6)) ** 3 * 0.5
        s.object.children[0].rotation.set(Math.sin(t * 1.1) * 0.022, 0, Math.sin(t * 0.8) * 0.035)
      } else if (s.site === 'leyline') {
        for (let k = 0; k < 6; k++) { const n = p[`n${k}`]; n.rotation.set(Math.sin(t * 2.6 + k * 2) * 0.12, Math.sin(t * 1.3 + k * 1.7) * 0.4, Math.sin(t * (near === s.site ? 14 : 3) + k) * 0.13) }
      } else if (s.site === 'tweetz') {
        const hop = Math.abs(Math.sin(t * 3))
        s.object.children[0].position.y = hop * 0.16; s.object.children[0].rotation.z = Math.sin(t * 3) * 0.05
        p.arm.rotation.set(Math.sin(t * 1.7) * 0.2, 0, Math.sin(t * 2.3) * 0.16)
        p.likes.position.y = 4 + Math.sin(t * 2.2) * 0.25; p.likes.rotation.y = Math.sin(t * 0.9) * 0.5
      } else if (s.site === 'demain') {
        const bite = Math.max(0, Math.sin(t * 1.1)) ** 2 * (near === s.site ? 0.35 : 1)
        p.doorL.rotation.y = 0.25 + bite * 0.9; p.doorR.rotation.y = -0.25 - bite * 0.9
        for (let k = 0; k < 3; k++) p[`cloth${k}`].rotation.set(Math.sin(t * 2.4 + k) * 0.16, 0, Math.sin(t * 2 + k * 1.8) * 0.2)
      } else if (s.site === 'onecrew') {
        p.hull.rotation.set(Math.sin(t * 1.3) * 0.09, 0, Math.sin(t * 0.9) * 0.07); p.sails.rotation.copy(p.hull.rotation); p.flag.rotation.copy(p.hull.rotation)
        p.flag.rotation.y = Math.sin(t * 5) * 0.3
      } else if (s.site === 'memoria') {
        const clack = near === s.site ? Math.abs(Math.sin(t * 9)) : Math.max(0, Math.sin(t * 2.2)) ** 6
        p.jaw.rotation.x = clack * 0.2; p.head.rotation.set(-clack * 0.1, Math.sin(t * 0.8) * 0.16, Math.sin(t * 1.4) * 0.05)
        p.flames.scale.y = 1 + Math.sin(t * 13) * 0.12
      } else if (s.site === 'about') {
        const b = Math.abs(Math.sin(t * 2.6))
        p.ball.position.set(-1.9, 0.34 + b * 1.1, 1.1); p.ball.rotation.x = t * 3
        p.screen.visible = Math.sin(t * 7) * Math.sin(t * 2.3) < 0.86
      } else if (s.site === 'fpl') {
        for (let k = 0; k < 4; k++) { const r = p[`rod${k}`]; const beat = (t * 0.7 + k * 0.37) % 1; r.rotation.z = (k % 2 ? 1 : -1) * (beat < 0.3 ? beat / 0.3 : 0) * Math.PI * 2; r.position.z = Math.sin(t * 1.9 + k * 2) * 0.2 }
      }
    }
    // Tout ce qui a un œil regarde passer le touriste.
    eyes.forEach((e, i) => {
      v1.copy(target).addScaledVector(player.dir, 1.2).sub(e.world)
      const close = v1.length() < 15
      const f = close ? v1.normalize() : v1.set(0, 0, 1).applyQuaternion(e.quaternion)
      standing(v2.copy(e.dir).addScaledVector(f, -e.dir.dot(f)).normalize(), f, q1)
      e.look.slerp(q1, damp(close ? 6 : 1.5, dt))
      const lid = (t + e.blink) % 5 < 0.13 ? 0.12 : 1
      one.set(e.scale, e.scale * lid, e.scale)
      m1.compose(e.world, e.look, one)
      for (const m of eyeMeshes) m.inst.setMatrixAt(i, m2.multiplyMatrices(m1, m.local))
    })
    for (const m of eyeMeshes) m.inst.instanceMatrix.needsUpdate = true

    for (const s of socks) {
      if (s.taken) { s.taken += dt; const k = Math.max(0, 1 - (s.taken - 1) * 1.8); s.object.scale.setScalar(1.25 * k); s.object.visible = k > 0 }
      s.object.position.copy(s.base).addScaledVector(s.dir, 0.6 + Math.sin(t * 2.4) * 0.14 + (s.taken ? (s.taken - 1) * 3 : 0))
      s.object.children[0].rotation.y = t * 1.6 + (s.taken ? s.taken * 14 : 0)
    }

    ship.parts.lights.rotation.y = t * (mode === 'fly' ? 5 : 0.9)
    if (mode !== 'fly') { ship.object.children[0].position.y = Math.sin(t * 1.8) * 0.1; ship.object.children[0].rotation.z = Math.sin(t * 1.3) * 0.045 }

    const o = t * 0.13
const hostWorld = worlds[mode === 'orbit' ? orbit.on : player.on]
    satAt.lerp(v1.copy(hostWorld.center), damp(1.5, dt))
    satSize += (hostWorld.radius - satSize) * damp(1.5, dt)
    sat.object.position.set(Math.cos(o) * (satSize + 11), Math.sin(o) * satSize * 0.8 + 6, Math.sin(o + 0.6) * (satSize + 8)).add(satAt)
    sat.object.rotation.set(t * 0.21, t * 0.34, Math.sin(t) * 0.3)

    // Astronaute
    if (!fly.active) { fly.wait -= dt; if (fly.wait <= 0 && !paused) launchAstro() } else {
      fly.t += dt / fly.span
      fly.panic = Math.max(0, fly.panic - dt)
      const k = fly.t
      const a = astro.object
      a.position.lerpVectors(fly.a, fly.b, k).addScaledVector(view.up, Math.sin(k * Math.PI) * fly.arc + Math.sin(t * 1.6) * 0.18)
      const wild = 1 + fly.panic * 2.5
      fly.turn += dt * wild
      a.quaternion.copy(fly.face)
        .multiply(q1.setFromAxisAngle(v1.set(0, 0, 1), -fly.side * (fly.turn * 0.55 + 0.4)))
        .multiply(q1.setFromAxisAngle(v1.set(0, 1, 0), Math.sin(fly.turn * 0.8) * 0.7))
      const { armL, armR, legL, legR, head } = astro.parts
      const f = t * 7 * wild
      armL.rotation.set(Math.sin(f) * 0.9, 0, Math.cos(f) * 0.85); armR.rotation.set(Math.cos(f * 1.1) * 0.9, 0, Math.sin(f * 1.1) * 0.85)
      legL.rotation.x = Math.sin(f * 0.8) * 0.8; legR.rotation.x = -Math.sin(f * 0.8 + 0.5) * 0.8
      head.rotation.y = Math.sin(t * 3.1) * 0.5
      if (k >= 1) { fly.active = false; fly.wait = 7 + Math.random() * 7 }
    }
    astro.object.visible = fly.active

    puffs.forEach((q, i) => {
      if (q.life > 0) { q.life -= dt; q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 2.2) }
      const k = clamp(q.life / q.max, 0, 1)
      puffMesh.setMatrixAt(i, m1.compose(q.p, q1.identity(), one.setScalar(q.s * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.87))))
    })
    puffMesh.instanceMatrix.needsUpdate = true
    sky.position.copy(camera.position)
    sky.children[1].material.uniforms.t.value = t
  }

  // --- Repères HTML ----------------------------------------------------------------------------
  let width = 1; let height = 1
  function pin(el, world, show, { edge = 0, keep = false } = {}) {
    if (show) {
      v1.copy(world).project(camera)
      const behind = v1.z > 1
      let x = (behind ? -v1.x : v1.x); let y = (behind ? -v1.y : v1.y)
      if (edge && (behind || Math.abs(x) > 0.8 || Math.abs(y) > 0.6)) { const k = Math.min(0.8 / Math.abs(x || 1e-3), 0.6 / Math.abs(y || 1e-3)); if (behind || k < 1) { x *= k; y *= k } } else if (behind) show = false
      let px = (x + 1) / 2 * width; let py = (1 - y) / 2 * height
      if (keep) {
        if (el.shown !== show) { el.half = el.offsetWidth / 2 + 8; el.tall = el.offsetHeight + 6 }
        px = clamp(px, el.half, width - el.half)
        py = Math.max(py, height < 480 ? 104 : 124)
        // Deux étiquettes ne se recouvrent jamais : la seconde descend sous la première.
        for (const q of taken) if (Math.abs(q.px - px) < q.half + el.half - 10 && Math.abs(q.py - py) < el.tall) py = q.py + el.tall
        taken.push({ px, py, half: el.half })
      }
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
    if (el.shown !== show) { el.shown = show; el.classList.toggle('is-shown', show) }
  }
  const taken = []
  function overlayFrame() {
    taken.length = 0
    for (const s of spots) {
      const far = s.dir.angleTo(player.dir) * worlds[s.on].radius
      v2.copy(s.top).addScaledVector(s.dir, ({ cpas: 4.6, fpl: 1.1, demain: 2.7, tweetz: 3.2, onecrew: 3, memoria: 2.4, about: 1.3 }[s.site] ?? 3) * s.size * s.grow)
      const above = mode === 'orbit' && s.on === orbit.on && facing(s) > 0.12
      pin(s.label, v2, !paused && (above || (mode === 'walk' && s.on === player.on && far < 24 && far > s.solid + 2.4)), { keep: above })
    }
    v2.copy(astro.object.position).addScaledVector(view.up, 1.9)
    pin(bubble, v2, fly.active && !paused && fly.t > 0.12 && fly.t < 0.86)
    overlay.classList.toggle('is-orbit', mode === 'orbit')
    all.forEach((w, k) => {
      const show = mode === 'fly' && !flight.land && !paused && (w.id !== flight.from || flight.time > 6)
      if (show) {
        markers[k].textContent = `${names[w.id]} · ${Math.max(0, Math.round((flight.position.distanceTo(w.center) - w.radius) * 10))} m`
        markers[k].classList.toggle('is-goal', w.id === flight.goal)
        v2.copy(w.center).addScaledVector(view.up, w.radius + 2)
      }
      pin(markers[k], v2, show, { edge: 1 })
    })
    const here = worlds[mode === 'orbit' ? orbit.on : player.on]
    const seen = v4.copy(camera.position).sub(here.center).normalize().dot(v2.copy(sat.object.position).sub(here.center).normalize()) > -0.25
    v2.copy(sat.object.position).addScaledVector(view.up, 2)
    pin(mail, v2, mode === 'orbit' && !paused && seen && Math.abs(v3.copy(v2).project(camera).x) < 0.9)
    const s = input.state.stick
    stick.classList.toggle('is-shown', Boolean(s) && !paused)
    if (s) {
      stick.style.transform = `translate(${s.sx}px, ${s.sy}px) translate(-50%, -50%)`
      stick.firstChild.style.transform = `translate(${s.x * 34}px, ${-s.y * 34}px)`
    }
  }

  // --- Boucle -------------------------------------------------------------------------------------
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2)
  let clock = 0; let last = 0; let raf = 0; let slow = 0; let seen = 0; let tick = 0
  let shift = 0; let shiftY = 0; let inset = { right: 0, bottom: 0 }
  function resize() {
    width = canvas.clientWidth || 1; height = canvas.clientHeight || 1
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
  }
  /** Étendue couverte par les ombres. */
  function reach(size) {
    const c = sun.shadow.camera
    if (c.right === size) return
    Object.assign(c, { left: -size, right: size, top: size, bottom: -size, far: size > 17 ? 100 : 70 })
    c.updateProjectionMatrix()
  }
  function step(dt) {
    clock += dt
    const i = input.read()
    if (mode === 'orbit') circle(dt, i)
    else if (mode === 'walk') walk(dt, i)
    else pilot(dt, i)
    i.lookX = i.lookY = 0
    i.jump = false
    shift += (inset.right / 2 - shift) * damp(6, dt); shiftY += (inset.bottom / 2 - shiftY) * damp(6, dt)
    camera.setViewOffset(width, height, shift, shiftY, width, height)
    camera.updateMatrixWorld()
    animateWorld(dt)
    // Le soleil suit le joueur : jamais de face plongée dans le noir.
    const haze = mode === 'orbit' ? 400 : 60
    scene.fog.near = haze; scene.fog.far = haze + 150
    if (mode === 'orbit') {
      const w = worlds[orbit.on]
      right.crossVectors(v1.copy(w.center).sub(view.position).normalize(), view.up).normalize()
      sun.target.position.copy(w.center)
      sun.position.copy(w.center).addScaledVector(v1, -34).addScaledVector(right, -24).addScaledVector(view.up, 26)
      reach(w.radius + 11)
      return
    }
    reach(17)
    const up = mode === 'walk' ? player.dir : flight.u
    const focus = mode === 'walk' ? heroAt : ship.object.position
    right.crossVectors(view.forward, up).normalize()
    sun.target.position.copy(focus)
    sun.position.copy(focus).addScaledVector(up, 24).addScaledVector(right, -15).addScaledVector(view.forward, -9)
  }
  function frame(time) {
    raf = requestAnimationFrame(frame)
    const raw = last ? (time - last) / 1000 : 0.016
    last = time
    if (raw < 0.25) {
      seen++
      if (raw > 0.024) slow++
      if (seen >= 60) { if (slow > 30 && dpr > 0.8) { dpr = Math.max(0.8, dpr - 0.25); resize() } slow = seen = 0 }
    }
    step(Math.min(raw, 0.05))
    if (tick++ % 8 === 0) for (const w of all) w.cull(camera.position)
    renderer.render(scene, camera)
    overlayFrame()
  }
  const wake = () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden) raf = requestAnimationFrame(frame) }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  document.addEventListener('visibilitychange', wake)
  resize()
  walk(0.001, input.read()) // place le touriste avant la première image
  near = null
  view.ready = false
  wake()

  return {
    action,
    visit: enterOrbit,
    overview: () => (mode === 'orbit' ? explore() : enterOrbit()),
    jump() { input.state.jump = true },
    pause(value, insets) { paused = value; inset = insets ?? { right: 0, bottom: 0 } },
    setNames(next) { names = next; for (const s of spots) { s.label.textContent = next[s.site]; s.label.dataset.year = next.years[s.site] ?? '' } mail.textContent = next.contact },
    /** Raccourci du menu : dépose le touriste devant un lieu. */
    goTo(site) {
      const s = spots.find((p) => p.site === site)
      if (!s) return
      const w = worlds[s.on]
      const home = hub(s.on)
      flight.land = null; hero.object.visible = true
      const near2 = mode === 'orbit' && orbit.on === s.on
      land()
      if (!near2) { settle = 1; view.ready = false }
      if (parked.on !== s.on) { parked.on = s.on; parked.dir.copy(PADS[s.on]) }
      parkShip()
      player.on = s.on
      player.target = null
      v1.copy(home).addScaledVector(s.dir, -home.dot(s.dir)).normalize()
      player.dir.copy(s.dir).addScaledVector(v1, (s.solid + 1.7) / w.radius).normalize()
      view.forward.copy(s.dir).sub(player.dir).normalize()
      player.forward.copy(view.forward)
      view.forward.applyAxisAngle(player.dir, 0.55) // de trois quarts, pour ne pas cacher le lieu
      view.pitch = 0.3
      player.h = 5; player.vh = 0
    },
    debug: { orbit, enterOrbit, player, view, flight, parked, fly, worlds, spots, socks, launchAstro, takeOff, stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, dpr, mode }) },
    dispose() {
      cancelAnimationFrame(raf)
      observer.disconnect()
      document.removeEventListener('visibilitychange', wake)
      input.dispose()
      overlay.replaceChildren()
      scene.traverse((o) => { o.geometry?.dispose?.() })
      renderer.dispose()
    },
  }
}
