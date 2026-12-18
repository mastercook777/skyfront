import { lanes, sides, places, docks } from './map'

export function dice(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
// All dimensions in world metres. Composite coarse salt, patched concrete,
// rubbed rubber and fine grain once when the harbor is built.
export function weather(c: CanvasRenderingContext2D) {
  const rand = dice(721)
  const rect = (x: number, z: number, w: number, h: number, col: string) => {
    c.fillStyle = col
    c.fillRect(x - w / 2, z - h / 2, w, h)
  }
  function arc(x: number, z: number, r: number, w: number, color: string, a = 0, b = 2 * Math.PI) {
    c.beginPath()
    c.arc(x, z, r, a, b)
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  function seam(x: number, z: number, along: number) {
    rect(x, z, 0.32, along, '#182530')
    for (let i = -along / 2 + 0.18; i < along / 2; i += 0.26) rect(x, z + i, 0.28, 0.08, '#849098')
    for (const s of sides) rect(x + s * 0.21, z, 0.049, along, '#dcd7bf')
  }
  function apron(x: number, z: number, sign: number) {
    c.save()
    c.translate(x, z)
    c.scale(sign, 0.762)
    rect(0, 0, 9.5, 10.6, '#343d49')
    rect(0, 0, 9.2, 10.3, '#b5b7a9')
    rect(0, 0, 9, 10.1, '#536570')
    arc(0, 0, 4, 0.18, '#fff0c5')
    arc(0, 0, 3.68, 0.07, '#fff0c5')
    for (const s of sides) {
      for (let i = -4; i <= 4; i++) rect(4.23 * s, i, 0.38, 0.14, '#f7bb54')
      rect(1.4 * s, 0, 0.52, 4.3, '#f4f0d5')
      rect(6.6, s * 2.4, 2.65, 0.17, '#f7c155')
      for (let j = 0; j < 3; j++) {
        c.save()
        c.translate(6 + j, 0.54 * s)
        c.rotate(-0.68 * s)
        rect(0, 0, 0.42, 1.55, '#ede5ce')
        c.restore()
      }
    }
    rect(0, 0, 2.8, 0.52, '#f4f0d5')
    c.restore()
  }
  for (const s of sides) {
    // Flight line, blast shields and apron access drains.
    for (const a of sides) {
      apron(-70.55 * s, 4 * a, s)
      seam(-75.45 * s, 4.8 * a, 9)
      rect(51 * s, 15 * a, 0.8, 23, '#18273199')
      seam(51 * s, 15 * a, 23)
      rect(47.8 * s, 10 * a, 2.45, 16, '#434d54')
      rect(47.8 * s, 10 * a, 2.13, 15.8, '#757d7a')
      for (let j = 0; j < 8; j++) rect(47.8 * s, (3 + j * 2) * a, 2.1, 0.081, '#e0cea8')
      for (let j = 0; j < 4; j++) {
        const z = (4 + j * 6) * a
        rect(59.3 * s, z, 1, 2.7, '#212f3770')
        for (let i = 0; i < 7; i++) rect(59.3 * s, z - 1.2 + i * 0.4, 0.81, 0.13, '#c8c9b8')
      }
      rect(81 * s, 12 * a, 12, 6, '#292f3e30')
      for (let j = 0; j < 4; j++) {
        const x = (76.5 + j * 3) * s
        rect(x, a * 11.5, 2.75, 4.7, '#24343f')
        rect(x, a * 11.5, 2.55, 4.48, '#72808a')
        rect(x, a * 10, 2.2, 0.4, s === -1 ? '#92ceee' : '#ed9b68')
        for (let i = 0; i < 5; i++) rect(x, (11 + i * 0.46) * a, 1.85, 0.16, '#485664')
      }
    }
  }
  for (const z of lanes) {
    for (const a of sides) {
      for (let x = -50; x <= 50; x += 10) {
        rect(x + 1, z + a * 4.2, 1.4, 0.26, '#dedbd0')
        rect(x - 1, z + a * 4.2, 1.4, 0.26, '#dedbd0')
      }
      for (let i = -6; i <= 6; i++) {
        const x = i * 4,
          edge = z + a * 6.38
        if (docks.some((p) => Math.abs(p.x - x) < 7 && Math.abs(p.z - edge) < 9)) continue
        rect(x, edge, 3.93, 1.84, '#1a2935')
        rect(x, edge, 3.74, 1.55, z > 0 ? '#839398' : '#777a75')
        rect(x, edge - 0.57 * a, 3.61, 0.12, '#c9cdc5')
        rect(x, edge + 0.54 * a, 3.6, 0.21, '#263442')
        if (z > 0) for (let j = -3; j <= 3; j++) rect(x + j * 0.4, edge, 0.21, 0.57, '#4f5c69')
      }
    }
  }
  rect(0, 36, 48, 0.65, '#22303b')
  for (const a of sides) {
    rect(0, 36 + 0.19 * a, 48, 0.115, '#f4be5d')
    for (let i = -4; i <= 4; i++) rect(5 * i, 36 + 2.38 * a, 2, 0.14, '#e6e5d1')
  }
  for (const { x, z } of places) {
    for (let j = 0; j < 32; j++) {
      const a = (Math.PI * j) / 16
      arc(x, z, 5.96, 0.69, j % 4 ? '#30404c' : '#e49d49', a, a + 0.175)
      arc(x, z, 4.54, 0.116, '#c8ccbb', a, a + 0.123)
    }
    arc(x, z + Math.sign(z) * 10, 4.42, 0.38, '#1d3542')
  }
  for (const { x, z } of docks) {
    for (const s of sides) {
      seam(x + s * 3.45, z, 8.6)
      for (let i = 0; i < 6; i++) rect(x + 2.95 * s, z + i * 1.5 - 3.75, 0.45, 0.38, '#303c4a')
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8
    arc(0, 0, 7.42, 0.65, i % 2 ? '#192934' : '#809499', a, a + 0.37)
    arc(0, 0, 6.7, 0.26, '#d69d48', a, a + 0.345)
    arc(0, 0, 5.5, 1.72, i % 2 ? '#5f6d74' : '#4b5c67', a, a + 0.36)
    arc(0, 0, 4.52, 0.14, '#c6d7d1', a, a + 0.37)
  }
  // Rubber paths follow traffic in both directions. Short overlapping arcs
  // vary the wear on the turnouts at opposite ends of the bridge.
  for (let i = 0; i < 190; i++) {
    const z = lanes[i % 2],
      a = rand() < 0.5 ? 1 : -1,
      l = rand() * 94 - 47
    const y = z + a * (1 + rand() * 2)
    for (const v of sides) rect(l, y + v * 0.6, rand() * 16 + 0.32, 0.14 + rand() * 0.34, '#0b16230c')
  }
  for (const a of sides)
    for (const s of sides) {
      c.save()
      c.scale(s, a)
      for (let i = 0; i < 52; i++) {
        const r = 10 + rand() * 6
        arc(42, 23, r, 0.13 + rand() * 0.37, '#0c192814', rand() * 0.8, 1 + rand() * 0.68)
        rect(42 + r, rand() * 20 + 8, 0.23, rand() * 17, '#16233212')
      }
      c.restore()
    }
  for (let i = 0; i < 870; i++) {
    const x = rand() * 180 - 90,
      z = rand() * 105 - 52
    c.save()
    c.translate(x, z)
    c.rotate(rand() * 6)
    const r = rand() ** 3 * 1.7
    for (let j = 0; j < 8; j++)
      rect(rand() * r, rand() * r, r * rand() * 2, 0.06 + rand() * 0.26, i % 3 ? '#1b293428' : '#e9c99824')
    c.restore()
  }
  const grain = document.createElement('canvas')
  grain.width = grain.height = 512
  const g = grain.getContext('2d')!,
    data = g.createImageData(512, 512)
  for (let i = 0; i < data.data.length; i += 4) {
    const q = rand() * 255
    data.data[i] = q + 7
    data.data[i + 1] = q
    data.data[i + 2] = q - 10
    data.data[i + 3] = 255
  }
  g.putImageData(data, 0, 0)
  c.save()
  c.globalCompositeOperation = 'overlay'
  for (const [side, alpha] of [
    [28, 0.29],
    [115, 0.23],
    [360, 0.16],
    [512, 0.15],
  ]) {
    c.globalAlpha = alpha * 0.285
    c.drawImage(grain, 0, 0, side, side, -94, -59, 188, 118)
  }
  c.restore()
}
