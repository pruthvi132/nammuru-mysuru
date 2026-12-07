import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Things a character wears on top of the model: a Mysore peta, jasmine in the hair, glasses, a cap, a beret,
// a cycling helmet, a backpack, a camera, a rolled yoga mat. Each is a few primitives, built in the model's
// own space at its rest pose and then parented to the bone it rides on (head or chest), so it moves with
// the animation. Each bone's parts are merged into one vertex-coloured mesh: one draw call per bone.

export type ExtraKind = 'peta' | 'mallige' | 'glasses' | 'cap' | 'capBack' | 'beret' | 'helmet' | 'backpack' | 'camera' | 'mat'
export type Extra = { kind: ExtraKind; c?: string; c2?: string }

type Part = { geo: THREE.BufferGeometry; color: THREE.Color }

const GOLD = '#D9A93A'

/** Rest-pose landmarks of the modular rig, in the model's space. */
type Frame = {
  base: THREE.Vector3 // the Head bone (bottom of the skull)
  top: THREE.Vector3 // Head_end (crown)
  hh: number // head height
  r: number // head half-width
  chest: THREE.Vector3
  m: number // model units per metre
}

function frameOf(root: THREE.Object3D, height: number): Frame | null {
  const head = root.getObjectByName('Head')
  const end = root.getObjectByName('Head_end')
  const chest = root.getObjectByName('Chest')
  if (!head || !end || !chest) return null
  const base = new THREE.Vector3().setFromMatrixPosition(head.matrixWorld)
  const top = new THREE.Vector3().setFromMatrixPosition(end.matrixWorld)
  const hh = base.distanceTo(top)
  return { base, top, hh, r: hh * 0.56, chest: new THREE.Vector3().setFromMatrixPosition(chest.matrixWorld), m: height / 1.75 }
}

function part(geo: THREE.BufferGeometry, color: string, at: THREE.Vector3, rot?: THREE.Euler, scale?: THREE.Vector3): Part {
  const g = geo.toNonIndexed()
  const mtx = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(rot ?? new THREE.Euler()), scale ?? new THREE.Vector3(1, 1, 1))
  g.applyMatrix4(mtx)
  g.deleteAttribute('uv')
  return { geo: g, color: new THREE.Color(color) }
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** Head-borne extras. +Z is the face, +Y up (the model's rest pose). */
function headParts(e: Extra, f: Frame): Part[] {
  const { top, base, hh, r } = f
  const cx = (top.x + base.x) / 2
  const cz = (top.z + base.z) / 2
  const out: Part[] = []
  switch (e.kind) {
    case 'peta': {
      // the Mysore peta: a stiff round turban, a zari band at the brow, the raised fold sweeping up at the front
      const c = e.c ?? '#F4EBD6'
      const g = e.c2 ?? GOLD
      const y = top.y - hh * 0.34
      out.push(part(new THREE.CylinderGeometry(r * 1.12, r * 1.04, hh * 0.46, 18), c, V(cx, y, cz)))
      out.push(part(new THREE.SphereGeometry(r * 1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, V(cx, y + hh * 0.2, cz), undefined, V(1, 0.42, 1)))
      out.push(part(new THREE.TorusGeometry(r * 1.06, hh * 0.04, 6, 24), g, V(cx, y - hh * 0.17, cz), new THREE.Euler(Math.PI / 2, 0, 0)))
      for (let i = 0; i < 3; i++) out.push(part(new THREE.TorusGeometry(r * (1.1 - i * 0.02), hh * 0.018, 4, 24), g, V(cx, y + hh * (0.02 + i * 0.09), cz), new THREE.Euler(Math.PI / 2, 0, 0)))
      // the front fold: an upright half-fan over the brow, leaning back, edged in gold
      const fan = V(cx + r * 0.12, y + hh * 0.3, cz + r * 0.5)
      out.push(part(new THREE.CylinderGeometry(r * 0.7, r * 0.7, hh * 0.09, 18, 1, false, Math.PI / 2, Math.PI), c, fan, new THREE.Euler(Math.PI / 2 - 0.3, 0, 0.12)))
      out.push(part(new THREE.TorusGeometry(r * 0.7, hh * 0.028, 5, 18, Math.PI), g, fan.clone().add(V(0, 0, hh * 0.05)), new THREE.Euler(-0.3, 0, 0.12)))
      for (const a of [0.55, 1.05, 1.55, 2.05, 2.55]) out.push(part(new THREE.BoxGeometry(hh * 0.02, r * 0.66, hh * 0.1), g, fan.clone().add(V(Math.cos(a) * r * 0.33, Math.sin(a) * r * 0.32, hh * 0.02)), new THREE.Euler(-0.3, 0, a - Math.PI / 2 + 0.12)))
      break
    }
    case 'mallige': {
      // a string of jasmine wound round the back of the head, two ends falling behind
      const y = base.y + hh * 0.55
      const n = 13
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.62 + (0.76 * i) / (n - 1))
        out.push(part(new THREE.SphereGeometry(hh * 0.05, 6, 4), i % 4 === 2 ? '#F28C28' : '#FFFDF6', V(cx + Math.sin(a) * r * 1.02, y, cz + Math.cos(a) * r * 1.02)))
      }
      for (const s of [-1, 1])
        for (let k = 1; k <= 4; k++) out.push(part(new THREE.SphereGeometry(hh * 0.045, 6, 4), '#FFFDF6', V(cx + s * r * 0.28, y - k * hh * 0.09, cz - r * 1.0 - k * hh * 0.01)))
      break
    }
    case 'glasses': {
      const c = e.c ?? '#1E1F24'
      const y = base.y + hh * 0.5
      const z = cz + r * 0.97
      for (const s of [-1, 1]) {
        out.push(part(new THREE.TorusGeometry(hh * 0.12, hh * 0.022, 5, 16), c, V(cx + s * r * 0.4, y, z)))
        out.push(part(new THREE.BoxGeometry(hh * 0.03, hh * 0.03, r * 0.95), c, V(cx + s * r * 0.86, y + hh * 0.02, z - r * 0.46)))
      }
      out.push(part(new THREE.BoxGeometry(r * 0.2, hh * 0.03, hh * 0.03), c, V(cx, y + hh * 0.03, z)))
      break
    }
    case 'cap':
    case 'capBack': {
      const c = e.c ?? '#1E1F24'
      const y = top.y - hh * 0.42
      const dir = e.kind === 'cap' ? 1 : -1
      out.push(part(new THREE.SphereGeometry(r * 1.08, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, V(cx, y, cz), undefined, V(1, 1.0, 1.05)))
      out.push(part(new THREE.CylinderGeometry(r * 0.78, r * 0.78, hh * 0.04, 16, 1, false, -Math.PI / 2, Math.PI), e.c2 ?? c, V(cx, y + hh * 0.01, cz + dir * r * 0.62), new THREE.Euler(0, dir === 1 ? 0 : Math.PI, 0), V(1, 1, 1.2)))
      out.push(part(new THREE.SphereGeometry(hh * 0.05, 6, 4), e.c2 ?? c, V(cx, y + r * 1.07, cz)))
      break
    }
    case 'beret': {
      const c = e.c ?? '#2B2F45'
      out.push(part(new THREE.SphereGeometry(r * 1.24, 18, 10), c, V(cx - r * 0.12, top.y - hh * 0.16, cz), new THREE.Euler(0, 0, 0.22), V(1, 0.3, 1)))
      out.push(part(new THREE.CylinderGeometry(hh * 0.03, hh * 0.04, hh * 0.08, 6), c, V(cx - r * 0.05, top.y - hh * 0.02, cz)))
      break
    }
    case 'helmet': {
      const c = e.c ?? '#F25C2A'
      const c2 = e.c2 ?? '#1E1F24'
      const y = top.y - hh * 0.46
      out.push(part(new THREE.SphereGeometry(r * 1.18, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, V(cx, y, cz - r * 0.08), undefined, V(1, 0.95, 1.22)))
      for (const s of [-1, 0, 1]) out.push(part(new THREE.BoxGeometry(hh * 0.07, hh * 0.06, r * 2.0), c2, V(cx + s * r * 0.4, y + r * 1.06 - Math.abs(s) * r * 0.16, cz - r * 0.1), new THREE.Euler(0, 0, s * 0.35)))
      out.push(part(new THREE.BoxGeometry(r * 1.4, hh * 0.05, r * 0.3), c2, V(cx, y + hh * 0.04, cz + r * 1.2), new THREE.Euler(-0.25, 0, 0)))
      break
    }
  }
  return out
}

/** Chest-borne extras. */
function chestParts(e: Extra, f: Frame): Part[] {
  const { chest, m } = f
  const out: Part[] = []
  switch (e.kind) {
    case 'backpack': {
      const c = e.c ?? '#1F4E8C'
      const c2 = e.c2 ?? '#F2A51A'
      out.push(part(new THREE.BoxGeometry(0.34 * m, 0.4 * m, 0.17 * m), c, V(chest.x, chest.y - 0.08 * m, chest.z - 0.22 * m)))
      out.push(part(new THREE.BoxGeometry(0.26 * m, 0.15 * m, 0.06 * m), c2, V(chest.x, chest.y - 0.18 * m, chest.z - 0.32 * m)))
      out.push(part(new THREE.SphereGeometry(0.17 * m, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), c, V(chest.x, chest.y + 0.12 * m, chest.z - 0.22 * m), undefined, V(1, 0.35, 0.5)))
      for (const s of [-1, 1]) out.push(part(new THREE.BoxGeometry(0.04 * m, 0.34 * m, 0.03 * m), c2, V(chest.x + s * 0.12 * m, chest.y - 0.02 * m, chest.z + 0.15 * m)))
      break
    }
    case 'camera': {
      const c = e.c ?? '#1E1F24'
      const at = V(chest.x + 0.02 * m, chest.y - 0.14 * m, chest.z + 0.21 * m)
      out.push(part(new THREE.BoxGeometry(0.21 * m, 0.14 * m, 0.1 * m), c, at))
      out.push(part(new THREE.CylinderGeometry(0.05 * m, 0.056 * m, 0.11 * m, 14), '#3A3D45', V(at.x + 0.02 * m, at.y, at.z + 0.1 * m), new THREE.Euler(Math.PI / 2, 0, 0)))
      out.push(part(new THREE.CylinderGeometry(0.042 * m, 0.042 * m, 0.01 * m, 14), '#6E8FB8', V(at.x + 0.02 * m, at.y, at.z + 0.16 * m), new THREE.Euler(Math.PI / 2, 0, 0)))
      out.push(part(new THREE.BoxGeometry(0.04 * m, 0.03 * m, 0.04 * m), '#C4252F', V(at.x - 0.07 * m, at.y + 0.085 * m, at.z)))
      // the strap, over the neck
      out.push(part(new THREE.TorusGeometry(0.115 * m, 0.01 * m, 4, 20), e.c2 ?? '#C4252F', V(chest.x, chest.y + 0.02 * m, chest.z + 0.07 * m), new THREE.Euler(Math.PI / 2 - 0.75, 0, 0), V(1, 1.5, 1)))
      break
    }
    case 'mat': {
      const c = e.c ?? '#2F6B4F'
      const at = V(chest.x, chest.y - 0.02 * m, chest.z - 0.2 * m)
      out.push(part(new THREE.CylinderGeometry(0.065 * m, 0.065 * m, 0.66 * m, 14), c, at, new THREE.Euler(0, 0, 0.95)))
      for (const s of [-1, 1]) out.push(part(new THREE.TorusGeometry(0.068 * m, 0.008 * m, 4, 14), e.c2 ?? '#F3EDE1', at.clone().add(V(s * 0.17 * m, s * 0.13 * m, 0)), new THREE.Euler(0, Math.PI / 2, 0.95)))
      // the strap across the chest
      out.push(part(new THREE.BoxGeometry(0.035 * m, 0.5 * m, 0.02 * m), e.c2 ?? '#F3EDE1', V(chest.x - 0.02 * m, chest.y - 0.06 * m, chest.z + 0.15 * m), new THREE.Euler(0, 0, -0.75)))
      break
    }
  }
  return out
}

const HEAD_KINDS: ExtraKind[] = ['peta', 'mallige', 'glasses', 'cap', 'capBack', 'beret', 'helmet']

function mount(bone: THREE.Object3D, parts: Part[], material: THREE.Material) {
  if (!parts.length) return
  const geos = parts.map((p) => {
    const n = p.geo.getAttribute('position').count
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) (col[i * 3] = p.color.r), (col[i * 3 + 1] = p.color.g), (col[i * 3 + 2] = p.color.b)
    p.geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return p.geo
  })
  const geo = mergeGeometries(geos, false)
  if (!geo) return
  const mesh = new THREE.Mesh(geo, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.name = 'extras'
  // the parts were built in model space at rest: undo the bone's rest transform so they ride on it
  const holder = new THREE.Group()
  bone.matrixWorld.clone().invert().decompose(holder.position, holder.quaternion, holder.scale)
  holder.add(mesh)
  bone.add(holder)
}

/** Builds and attaches a character's extras. `height` is the model's height in its own units. */
export function addExtras(root: THREE.Object3D, extras: Extra[], height: number, material: THREE.Material) {
  root.updateMatrixWorld(true)
  const f = frameOf(root, height)
  if (!f) return
  const head = extras.filter((e) => HEAD_KINDS.includes(e.kind)).flatMap((e) => headParts(e, f))
  const chest = extras.filter((e) => !HEAD_KINDS.includes(e.kind)).flatMap((e) => chestParts(e, f))
  mount(root.getObjectByName('Head')!, head, material)
  mount(root.getObjectByName('Chest')!, chest, material)
}
