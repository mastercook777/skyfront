import * as T from 'three'
import {
  FULL_SALVO_HALF_ANGLE,
  FULL_SALVO_RANGE,
  FULL_SALVO_SECONDS,
  FULL_SALVO_WAVES,
  type FullSalvoWeapon,
} from './full-salvo'
export function mountFireControl(scene: T.Scene, sector: T.Group, game: HTMLElement) {
  const vertices: number[] = [],
    lines: number[] = [],
    segments: number[] = []
  const pt = (a: number, r: number) => [Math.sin(a) * r, 0, Math.cos(a) * r]
  const line = (a: number[], b: number[], out = lines) => out.push(...a, ...b)
  for (let i = 0; i < 64; i++) {
    const a = -FULL_SALVO_HALF_ANGLE + (2 * FULL_SALVO_HALF_ANGLE * i) / 64,
      b = a + (2 * FULL_SALVO_HALF_ANGLE) / 64
    vertices.push(0, 0, 0, ...pt(a, FULL_SALVO_RANGE), ...pt(b, FULL_SALVO_RANGE))
    line(pt(a, FULL_SALVO_RANGE), pt(b, FULL_SALVO_RANGE))
    for (const radius of [FULL_SALVO_RANGE / 3, (FULL_SALVO_RANGE * 2) / 3])
      if (i % 4 < 3) line(pt(a, radius), pt(b, radius), segments)
    if (i % 4 === 0)
      line(pt(a, FULL_SALVO_RANGE - (i % 16 === 0 ? 1.35 : 0.65)), pt(a, FULL_SALVO_RANGE), segments)
  }
  for (const side of [-1, 1]) {
    line([0, 0, 0], pt(side * FULL_SALVO_HALF_ANGLE, FULL_SALVO_RANGE))
    for (const r of [8, 16, 24])
      line(pt(side * FULL_SALVO_HALF_ANGLE, r), pt(side * FULL_SALVO_HALF_ANGLE - 0.05 * side, r), segments)
  }
  for (let r = 3; r < FULL_SALVO_RANGE; r += 2.2)
    line([0, 0, r], [0, 0, Math.min(r + 1.1, FULL_SALVO_RANGE)], segments)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const mat = new T.MeshBasicMaterial({
    color: 0xe4b041,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const edgeG = new T.BufferGeometry()
  edgeG.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  const tickG = new T.BufferGeometry()
  tickG.setAttribute('position', new T.Float32BufferAttribute(segments, 3))
  const edgeM = new T.LineBasicMaterial({
    color: 0xffd36d,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  })
  const tickM = new T.LineBasicMaterial({
    color: 0xffe0a0,
    transparent: true,
    opacity: 0.67,
    depthWrite: false,
  })
  const scanVertices: number[] = []
  for (let i = 0; i < 64; i++) {
    const a = -FULL_SALVO_HALF_ANGLE + (2 * FULL_SALVO_HALF_ANGLE * i) / 64,
      b = a + (2 * FULL_SALVO_HALF_ANGLE) / 64
    const A = pt(a, 0.94),
      B = pt(b, 0.94),
      C = pt(b, 1),
      D = pt(a, 1)
    scanVertices.push(...A, ...B, ...C, ...A, ...C, ...D)
  }
  const scanG = new T.BufferGeometry()
  scanG.setAttribute('position', new T.Float32BufferAttribute(scanVertices, 3))
  const scanM = [0, 1].map(
    () =>
      new T.MeshBasicMaterial({
        color: 0xffd479,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        side: T.DoubleSide,
        toneMapped: false,
      }),
  )
  const scans = scanM.map((m, i) => {
    const scan = new T.Mesh(scanG, m)
    scan.position.y = 0.025 + i * 0.002
    return scan
  })
  const reticleG = new T.BufferGeometry()
  const cross: number[] = []
  for (const s of [-1, 1]) {
    cross.push(
      s * 0.9,
      0,
      FULL_SALVO_RANGE * 0.72,
      s * 0.24,
      0,
      FULL_SALVO_RANGE * 0.72,
      0,
      0,
      FULL_SALVO_RANGE * 0.72 + s * 0.9,
      0,
      0,
      FULL_SALVO_RANGE * 0.72 + s * 0.24,
    )
  }
  reticleG.setAttribute('position', new T.Float32BufferAttribute(cross, 3))
  const reticleM = new T.LineBasicMaterial({
    color: 0xffedb1,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    toneMapped: false,
  })
  const reticle = new T.LineSegments(reticleG, reticleM)
  reticle.position.y = 0.04
  sector.add(
    new T.Mesh(g, mat),
    new T.LineSegments(edgeG, edgeM),
    new T.LineSegments(tickG, tickM),
    ...scans,
    reticle,
  )
  sector.visible = false
  scene.add(sector)
  const updateSectorAnimation = (now: number, firing: boolean, charge: number) => {
    const t = now * 0.001,
      pulse = 0.5 + 0.5 * Math.sin(t * 5)
    mat.opacity = 0.12 + 0.045 * pulse + 0.035 * charge
    edgeM.opacity = firing ? 0.64 : 0.83 + 0.16 * pulse
    tickM.opacity = firing ? 0.48 : 0.55 + 0.2 * pulse
    for (let i = 0; i < scans.length; i++) {
      const u = (t * (firing ? 1.4 : 0.8) + i * 0.5) % 1,
        range = FULL_SALVO_RANGE * (0.08 + 0.92 * u)
      scans[i].scale.set(range, 1, range)
      scanM[i].opacity = (firing ? 0.35 : 0.6) * Math.sin(Math.PI * u)
    }
    reticleM.opacity = 0.65 + 0.3 * pulse
  }
  const dispose = () => {
    scene.remove(sector)
    g.dispose()
    mat.dispose()
    edgeG.dispose()
    edgeM.dispose()
    tickG.dispose()
    tickM.dispose()
    scanG.dispose()
    scanM.forEach((m) => m.dispose())
    reticleG.dispose()
    reticleM.dispose()
  }
  const salvoHud = document.createElement('section')
  salvoHud.id = 'salvoTactical'
  salvoHud.hidden = true
  salvoHud.innerHTML =
    '<div class="salvoTop"><span>VF-02 / FIRE CONTROL</span><b data-salvo-status>ARMING</b></div><div class="salvoHeadline"><strong>FULL SALVO</strong><span data-salvo-timer>2.4s</span></div><div class="salvoTrack"><i></i></div><div class="salvoMeta"><span data-salvo-motion>MOVE · 50%</span><span>100° / 26m</span><span data-salvo-ammo>24 / 24</span></div><div class="salvoRounds">' +
    Array.from({ length: 24 }, () => '<i></i>').join('') +
    '</div><div class="salvoHint">AIM · RELEASE TO FIRE</div>'
  game.append(salvoHud)
  return {
    salvoHud,
    updateSectorAnimation,
    dispose() {
      dispose()
      salvoHud.remove()
    },
  }
}
export function renderFireControl(
  salvoHud: HTMLElement,
  fullSalvo: FullSalvoWeapon,
  busy: boolean,
  progress: number,
  salvoSource: string | null,
  salvoDrag: unknown,
) {
  salvoHud.hidden = !busy
  salvoHud.dataset.phase = fullSalvo.active ? 'fire' : 'aim'
  salvoHud.style.setProperty('--salvo-progress', String(progress))
  salvoHud.querySelector('[data-salvo-status]')!.textContent = fullSalvo.active
    ? 'FIRE ALL'
    : fullSalvo.charge >= 1
      ? 'ARMED'
      : 'ARMING'
  salvoHud.querySelector('[data-salvo-timer]')!.textContent =
    (fullSalvo.active ? Math.max(0, FULL_SALVO_SECONDS - fullSalvo.elapsed) : FULL_SALVO_SECONDS).toFixed(1) +
    's'
  salvoHud.querySelector('[data-salvo-motion]')!.textContent = fullSalvo.active
    ? 'MOVEMENT LOCK'
    : 'MOVE · 50%'
  const left = FULL_SALVO_WAVES * 2 - (fullSalvo.active ? fullSalvo.launched : 0)
  salvoHud.querySelector('[data-salvo-ammo]')!.textContent = left + ' / 24'
  salvoHud.querySelectorAll('.salvoRounds i').forEach((e, i) => e.classList.toggle('spent', i >= left))
  salvoHud.querySelector('.salvoHint')!.textContent = fullSalvo.active
    ? 'SUPPRESSION · BRACED'
    : salvoSource === 'mouse'
      ? 'MOUSE AIM / WASD MOVE · RELEASE RMB'
      : salvoDrag
        ? 'DRAG SKILL TO AIM · LEFT STICK MOVE'
        : 'STEER TO AIM · RELEASE RT / SKILL'
}
