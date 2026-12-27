import { BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'
import { ink, toon, within } from './toon.js'

export const DEG = Math.PI / 180
export function seeded(seed) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
/** Angle depuis le pôle de départ, puis cap autour de lui. */
export function polar(away, around) {
  const a = away * DEG
  const o = around * DEG
  return new Vector3(Math.sin(a) * Math.sin(o), Math.cos(a), Math.sin(a) * Math.cos(o))
}

const UP = new Vector3(0, 1, 0)
/** Quaternion d'un objet posé sur la sphère : y vers le ciel, face avant (+z) vers `forward`. */
export function standing(up, forward, target = new Quaternion()) {
  const z = forward.clone().addScaledVector(up, -forward.dot(up)).normalize()
  const x = new Vector3().crossVectors(up, z)
  return target.setFromRotationMatrix(new Matrix4().makeBasis(x, up, z))
}
export const randomForward = (up, rnd) => new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(up).normalize()

export class Planet {
  constructor({ id, radius, center, seed, bumps, palette, clear, paths = [], detail }) {
    Object.assign(this, { id, radius, clear })
    this.center = new Vector3(...center)
    this.noise = new SimplexNoise({ random: seeded(seed) })
    this.bumps = bumps
    this.paths = paths
    this.crops = []
    this.group = new Group()
    this.group.position.copy(this.center)
    this.group.add(new Mesh(this.geometry(detail, paths), this.material(palette)))
    this.group.children[0].receiveShadow = true
  }

  fbm(p, f) {
    const n = this.noise
    return n.noise3d(p.x * f, p.y * f, p.z * f) * 0.62 + n.noise3d(p.x * f * 2.1 + 7, p.y * f * 2.1, p.z * f * 2.1) * 0.28 + n.noise3d(p.x * f * 4.3, p.y * f * 4.3 + 3, p.z * f * 4.3) * 0.1
  }

  /** Distance du sol au centre, dans une direction donnée. */
  ground(dir) {
    let h = this.fbm(dir, 1.9) * this.bumps
    for (const c of this.clear) {
      const d = dir.angleTo(c.dir) * this.radius
      if (d < c.r + 3) {
        const t = Math.min(1, Math.max(0, (d - c.r) / 3))
        h *= t * t * (3 - 2 * t)
      }
    }
    return this.radius + h
  }

  geometry(n, paths) {
    const position = []
    const marks = []
    const index = []
    const p = new Vector3()
    const faces = [[[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1]], [[-1, 0, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0]], [[0, -1, 0], [1, 0, 0]]]
    const normals = []
    const t1 = new Vector3(); const t2 = new Vector3(); const a = new Vector3(); const b = new Vector3()
    const e = 0.012
    for (const [w, u] of faces) {
      const W = new Vector3(...w); const U = new Vector3(...u); const V = new Vector3().crossVectors(W, U)
      const start = position.length / 3
      for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
        p.copy(W).addScaledVector(U, Math.tan((x / n * 2 - 1) * Math.PI / 4)).addScaledVector(V, Math.tan((y / n * 2 - 1) * Math.PI / 4)).normalize()
        const h = this.ground(p)
        position.push(p.x * h, p.y * h, p.z * h)
        t1.crossVectors(Math.abs(p.y) > 0.9 ? new Vector3(1, 0, 0) : UP, p).normalize(); t2.crossVectors(p, t1)
        const da = (this.ground(a.copy(p).addScaledVector(t1, e).normalize()) - h) / (e * this.radius)
        const db = (this.ground(b.copy(p).addScaledVector(t2, e).normalize()) - h) / (e * this.radius)
        a.copy(p).addScaledVector(t1, -da).addScaledVector(t2, -db).normalize()
        normals.push(a.x, a.y, a.z)
        let path = 9
        for (const [from, to] of paths) path = Math.min(path, this.arcDistance(p, from, to))
        marks.push(this.fbm(a.copy(p).addScalar(4), 1.5), this.fbm(b.copy(p).addScalar(-9), 2.6), path + this.noise.noise3d(p.x * 5, p.y * 5, p.z * 5) * 0.28)
        if (x < n && y < n) { const q = start + y * (n + 1) + x; index.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1) }
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
    g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
    g.setAttribute('marks', new BufferAttribute(new Float32Array(marks), 3))
    g.setIndex(index)
    return g
  }

  arcDistance(p, from, to) {
    const n = new Vector3().crossVectors(from, to).normalize()
    const off = Math.asin(n.dot(p)) + Math.sin(from.angleTo(p) * 5) * 0.035
    const on = p.clone().addScaledVector(n, -n.dot(p)).normalize()
    const whole = from.angleTo(to)
    const inside = from.angleTo(on) <= whole && to.angleTo(on) <= whole
    return (inside ? Math.abs(off) : Math.min(p.angleTo(from), p.angleTo(to))) * this.radius
  }

  /** Taches de couleur nettes à toute distance : les seuils sont calculés par pixel. */
  material(palette) {
    const m = toon.clone()
    m.vertexColors = false
    const [base, second, third, path] = palette.map((c) => new Color(c))
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { cA: { value: base }, cB: { value: second }, cC: { value: third }, cP: { value: path } })
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 marks; varying vec3 vMarks;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMarks = marks;')
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMarks; uniform vec3 cA, cB, cC, cP;
        float cut(float v, float at) { float f = fwidth(v); return smoothstep(at - f, at + f, v); }`)
        .replace('#include <color_fragment>', `
        vec3 soil = mix(cA, cB, cut(vMarks.x, 0.12));
        soil = mix(soil, soil * 0.8, cut(vMarks.x, 0.09) * (1.0 - cut(vMarks.x, 0.12)));
        soil = mix(soil, cC, cut(vMarks.y, 0.26));
        soil = mix(soil, soil * 0.84, cut(vMarks.y, 0.36));
        soil = mix(soil, cP, 1.0 - cut(vMarks.z, 0.75));
        diffuseColor.rgb = soil;`)
    }
    m.customProgramCacheKey = () => 'planet'
    return m
  }

  /** Sème un modèle en instances. Renvoie les positions, pour les collisions et les animations. */
  scatter(models, name, count, seed, { scale = [0.7, 1.3], sink = 0, margin = 1.2 } = {}) {
    const rnd = seeded(seed)
    const spots = []
    let guard = 0
    while (spots.length < count && guard++ < count * 30) {
      const z = rnd() * 2 - 1; const o = rnd() * Math.PI * 2; const r = Math.sqrt(1 - z * z)
      const dir = new Vector3(r * Math.cos(o), z, r * Math.sin(o))
      if (this.clear.some((c) => dir.angleTo(c.dir) * this.radius < c.r + margin)) continue
      if (this.paths.some(([a, b]) => this.arcDistance(dir, a, b) < 0.9 + margin)) continue
      const s = scale[0] + rnd() * (scale[1] - scale[0])
      const quaternion = standing(dir, randomForward(dir, rnd))
      if (spots.some((p) => p.dir.angleTo(dir) * this.radius < margin * 0.8)) continue
      spots.push({ dir, scale: s, quaternion, position: dir.clone().multiplyScalar(this.ground(dir) - sink * s) })
    }
    const meshes = []
    models[name].updateMatrixWorld(true)
    models[name].traverse((o) => {
      if (!o.isMesh || within(o, 'eyeplant_eye')) return
      const inst = new InstancedMesh(o.geometry, o.material, spots.length)
      inst.castShadow = o.material !== ink
      inst.receiveShadow = false
      const m = new Matrix4()
      spots.forEach((s, i) => inst.setMatrixAt(i, m.compose(s.position, s.quaternion, new Vector3(s.scale, s.scale, s.scale)).multiply(o.matrixWorld)))
      inst.frustumCulled = false
      this.group.add(inst)
      meshes.push({ inst, matrices: inst.instanceMatrix.array.slice() })
    })
    this.crops.push({ spots, meshes, small: name === 'tuft' })
    return { spots, meshes }
  }

  /** N'envoie à la carte graphique que les instances au-dessus de l'horizon vu de la caméra. */
  cull(eye) {
    const to = eye.clone().sub(this.center)
    const d = to.length()
    to.divideScalar(d)
    const limit = Math.cos(Math.min(Math.PI, Math.acos(Math.min(1, this.radius / d)) + Math.acos(this.radius / (this.radius + 3.2)) + 0.06))
    for (const { spots, meshes, small } of this.crops) {
      let n = 0
      if (!small || d < this.radius + 48) spots.forEach((s, i) => {
        if (s.dir.dot(to) < limit) return
        for (const { inst, matrices } of meshes) inst.instanceMatrix.array.set(matrices.subarray(i * 16, i * 16 + 16), n * 16)
        n++
      })
      for (const { inst } of meshes) { inst.count = n; inst.visible = n > 0; inst.instanceMatrix.needsUpdate = true }
    }
  }
}
