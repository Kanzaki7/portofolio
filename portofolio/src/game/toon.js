import { BackSide, DataTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshToonMaterial, NearestFilter, RedFormat } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

// Trois tons francs, comme une case de BD.
const ramp = new DataTexture(new Uint8Array([105, 175, 255, 255]), 4, 1, RedFormat)
ramp.minFilter = ramp.magFilter = NearestFilter
ramp.needsUpdate = true

/** Le décor qui passe entre la caméra et le joueur s'efface en pointillés. */
const fade = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNear;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vNear = 99.0;
      #ifdef USE_INSTANCING
        vNear = -mvPosition.z;
      #endif`)
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNear;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vNear < 7.5) {
        vec2 cell = mod(floor(gl_FragCoord.xy / 2.0), 2.0);
        if (smoothstep(4.0, 7.5, vNear) < (cell.x + abs(cell.x - cell.y) * 2.0 + 0.5) / 4.0) discard;
      }`)
}

/** Liseré clair sur les bords : il détache les objets du ciel sombre. */
const rim = (shader) => {
  fade(shader)
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    float edge = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
    outgoingLight += vec3(0.55, 0.36, 0.95) * edge * 0.38;
    #include <opaque_fragment>`)
}
export const toon = new MeshToonMaterial({ vertexColors: true, gradientMap: ramp })
toon.onBeforeCompile = rim
export const glow = new MeshBasicMaterial({ vertexColors: true })
export const glass = new MeshPhysicalMaterial({ color: '#b8fff4', transparent: true, opacity: 0.26, roughness: 0.05, side: DoubleSide, depthWrite: false })

/** Contour à l'encre : la même forme, retournée et gonflée d'une épaisseur constante à l'écran. */
export const ink = new MeshBasicMaterial({ color: '#1d1430', side: BackSide })
ink.onBeforeCompile = (shader) => {
  fade(shader)
  shader.vertexShader = shader.vertexShader
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec3 inkNormal = normal;
      #ifdef USE_INSTANCING
        inkNormal = mat3(instanceMatrix) * inkNormal;
      #endif
      inkNormal = normalize(normalMatrix * inkNormal);
      mvPosition.xyz += inkNormal * clamp(-mvPosition.z * 0.0026, 0.008, 0.06);
      gl_Position = projectionMatrix * mvPosition;`)
}

export function outlined(mesh) {
  const line = new Mesh(mesh.geometry, ink)
  line.raycast = () => {}
  mesh.add(line)
  return mesh
}

export async function loadModels(url) {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  const models = {}
  for (const root of [...scene.children]) {
    root.traverse((o) => {
      if (!o.isMesh) return
      const kind = o.material.name
      o.material = kind === 'glow' ? glow : kind === 'glass' ? glass : toon
      o.castShadow = kind === 'toon'
      o.receiveShadow = kind === 'toon'
    })
    const list = []
    root.traverse((o) => { if (o.isMesh && o.material === toon) list.push(o) })
    list.forEach(outlined)
    models[root.name] = root
  }
  return models
}

/** Copie d'un modèle avec accès direct à ses pièces : parts.body, parts.head… */
export function spawn(models, name) {
  const object = models[name].clone()
  const parts = {}
  object.traverse((o) => { if (o.name.startsWith(`${name}_`) && !(o.name.slice(name.length + 1) in parts)) parts[o.name.slice(name.length + 1)] = o })
  const holder = new Group()
  holder.add(object)
  return { object: holder, parts }
}

/** Vrai si l'objet appartient à la pièce nommée (contours et sous-maillages compris). */
export const within = (o, name) => { for (let p = o; p; p = p.parent) if (p.name === name) return true; return false }
