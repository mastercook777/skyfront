import * as T from 'three'
import { commandTower } from './station'
import { signals } from './signals'
import { dockyard } from './dockyard'
import { weather, dice } from './pavement'
import { cover, decks, docks, lanes, octagon, places, sides, id, pt, dist } from './map'
import { Battle } from './battle'

export const steel = 0x45596a,
  ink = 0x202d3d,
  silver = 0x97abb3,
  ivory = 0xe3e0ca,
  amber = 0xffac38,
  sea = 0x56ffe0
export const paint = (s: number) => (s === 1 ? 0x24aeff : s === -1 ? 0xff6536 : 0xbcc4bb)
const cube = new T.BoxGeometry(),
  barrel = new T.CylinderGeometry(1, 1, 1, 12),
  drum = new T.CylinderGeometry(0.81, 1, 1, 8)
const finish = new T.MeshStandardMaterial({ metalness: 0.16, roughness: 0.72 })
const lit = new T.MeshBasicMaterial()
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
// Collect each rigid pivot's paint in instance attributes, including hazard markings.
export class Kit {
  rows = new Map<T.BufferGeometry, [T.Matrix4, number][]>()
  constructor(public root: T.Object3D) {}
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    yaw = 0,
    roll = 0,
    pitch = 0,
    geo: T.BufferGeometry = cube,
  ) {
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ'))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
    if (!this.rows.has(geo)) this.rows.set(geo, [])
    this.rows.get(geo)!.push([m, color])
  }
  cyl(x: number, y: number, z: number, r: number, h: number, c: number, taper = false, pitch = 0, roll = 0) {
    this.box(x, y, z, r, h, r, c, 0, roll, pitch, taper ? drum : barrel)
  }
  beam(a: number[], b: number[], w: number, c: number) {
    const [x, y, z] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - z
    this.box(
      x + dx / 2,
      y + dy / 2,
      z + dz / 2,
      w,
      w,
      Math.hypot(dx, dy, dz),
      c,
      Math.atan2(dx, dz),
      0,
      -Math.atan2(dy, Math.hypot(dx, dz)),
    )
  }
  finish() {
    for (const [geo, rows] of this.rows)
      for (const glow of [false, true]) {
        const list = rows.filter(([, c]) => [sea, 0xfff4aa, 0xff3910, 0x64eaff].includes(c) === glow)
        if (!list.length) continue
        const m = new T.InstancedMesh(geo, glow ? lit : finish, list.length)
        list.forEach(([a, c], i) => {
          m.setMatrixAt(i, a)
          m.setColorAt(i, new T.Color(c))
        })
        this.root.add(m)
      }
  }
}
export function ring(
  parent: T.Object3D,
  x: number,
  z: number,
  r: number,
  thick: number,
  color: number,
  y = 0.055,
) {
  const m = new T.Mesh(
    new T.RingGeometry(r - thick, r, 80),
    new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
  )
  m.rotation.x = -Math.PI / 2
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
function surface() {
  const random = dice(150)
  const canvas = document.createElement('canvas')
  canvas.width = 4096
  canvas.height = 2560
  const c = canvas.getContext('2d')!
  c.translate(2048, 1280)
  c.scale(22, 22)
  const path = new Path2D()
  for (const poly of [...decks, octagon]) {
    // All subpaths wind clockwise for a single continuous painted deck.
    const area = poly.reduce(
      (a, [x, z], i) => a + x * poly[(i + 1) % poly.length][1] - z * poly[(i + 1) % poly.length][0],
      0,
    )
    const p = area > 0 ? poly : poly.slice().reverse()
    path.moveTo(p[0][0], p[0][1])
    for (const [x, z] of p) path.lineTo(x, z)
    path.closePath()
  }
  c.fillStyle = '#898e8b'
  c.fill(path)
  c.clip(path)
  const rect = (x: number, z: number, w: number, h: number, col: string) => {
    c.fillStyle = col
    c.fillRect(x - w / 2, z - h / 2, w, h)
  }
  const text = (str: string, x: number, z: number, size: number, col = '#ede6cf') => {
    c.save()
    c.translate(x, z)
    c.scale(0.78, 1)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 ' + size + 'px Arial'
    c.fillStyle = col
    c.fillText(str, 0, 0)
    c.restore()
  }
  const line = (x: number, z: number, u: number, v: number, w: number, col: string, dash: number[] = []) => {
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(u, v)
    c.lineWidth = w
    c.strokeStyle = col
    c.setLineDash(dash)
    c.stroke()
    c.setLineDash([])
  }
  const road = (x: number, z: number, u: number, v: number) => {
    line(x, z, u, v, 11, '#5a636b')
    line(x, z, u, v, 10.45, '#b9b6a2')
    line(x, z, u, v, 10.13, '#596269')
    for (const a of [-1, 1]) line(x + a * 0.13, z, u + a * 0.13, v, 0.09, '#d6b66a')
    line(x, z, u, v, 0.14, '#f8ecc9', [1.55, 1.1])
  }
  for (const s of sides) {
    road(55 * s, -36, 55 * s, 36)
    for (const z of lanes) {
      road(71 * s, (z * 10) / 36, 55 * s, z)
      rect(55 * s, z, 10, 10, '#626d73')
      for (let i = 0; i < 8; i++) rect(s * (50.5 + i * 1.25), z - Math.sign(z) * 6, 0.6, 1.6, '#d9d3c0')
    }
    rect(s * 79, 0, 19, 42, '#757f83')
    for (const k of sides) {
      const x = s * 73,
        z = k * 10
      rect(x, z, 9, 7, '#3d4d59')
      rect(x, z, 8.65, 6.65, '#788489')
      for (let i = -2; i <= 2; i++) line(x + i * 1.5, z - 3, x + i * 1.5 - 1.8 * s, z + 3, 0.23, '#edd39c')
      text(k === 1 ? 'S' : 'N', x, z + 1.1 * k, 2.1)
    }
    text(s === -1 ? '01' : '02', s * 71, 17, 4.4)
  }
  rect(0, 36, 101, 16, '#465465')
  for (const z of lanes) {
    road(-55, z, 55, z)
    for (let i = -50; i <= 50; i += 10) {
      rect(i, z, 0.11, 14, '#293b47')
      for (const k of sides) rect(i + 0.18 * k, z, 0.08, 14, '#9ba3a2')
    }
    for (const side of sides)
      for (const dx of [-1, 1])
        line(-55, z + side * 4.7 + dx * 0.12, 55, z + side * 4.7 + dx * 0.12, 0.095, '#f6cb75')
  }
  for (let x = -24; x <= 24; x += 6) {
    rect(x, -43, 5.9, 3.55, '#dbd4b9')
    rect(x, -43, 5.64, 3.25, '#505c65')
  }
  line(-50, -46.3, 50, -46.3, 0.15, '#fff1cc', [1, 0.7])
  for (const { x, z } of docks) {
    const s = Math.sign(z)
    rect(x, z, 11.8, 9.8, '#46535c')
    rect(x, z, 10, 9, '#778185')
    for (let j = -5; j < 6; j++) {
      line(x + j, z - 4.85 * s, x + j + 0.65, z - 3.75 * s, 0.55, '#ffbf45')
    }
    for (const a of sides) line(x + 3.9 * a, z - 3 * s, x + 3.9 * a, z + 7 * s, 0.2, '#edf0df')
    text(x < 0 ? 'L1' : 'L2', x, z, 3)
  }
  for (const { x, z } of places) {
    const s = Math.sign(z)
    rect(x, z + s * 10, 17.5, 10, '#56646b')
    for (const a of sides) {
      rect(x + a * 6.9, z + s * 10, 3.2, 9, '#344253')
      for (let j = -3; j <= 3; j++) rect(x + a * 6.9, z + s * 10 + j, 2.8, 0.09, '#aeac99')
    }
    rect(x, z, 10.8, 10.8, '#344651')
    rect(x, z, 10.22, 10.22, '#46535b')
    for (const a of sides)
      for (const v of sides) {
        rect(x + 3.78 * a, z + 4.84 * v, 2.2, 0.16, '#e9dbb5')
        rect(x + 4.84 * a, z + 3.78 * v, 0.16, 2.2, '#e9dbb5')
      }
    text(id(x, z), x, z, 3.1)
    rect(x, z + s * 10, 1.3, 4.3, '#9cffe4')
    rect(x, z + s * 10, 4.3, 1.3, '#9cffe4')
    for (const k of sides)
      for (let j = 0; j < 3; j++)
        line(x + k * (6 + j * 0.8), z - 1, x + k * (6.6 + j * 0.8), z + 1, 0.4, '#e7c17a')
  }
  rect(0, 0, 24, 22, '#3a4957')
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20
    line(
      8.5 * Math.sin(a),
      8.5 * Math.cos(a),
      9.5 * Math.sin(a),
      9.5 * Math.cos(a),
      0.34,
      i % 5 ? '#92a2aa' : '#ffc761',
    )
  }
  text('B', 0, 0, 7, '#ffd98c')
  for (let x = -90; x <= 90; x += 3)
    for (let z = -54; z <= 54; z += 3) {
      rect(x + 1.5, z + 1.5, 2.97, 2.97, 'rgba(20,38,52,' + 0.08 * random() + ')')
      line(x, z, x + 3, z, 0.032, '#24394766')
      line(x, z, x, z + 3, 0.032, '#25354066')
    }
  for (let i = 0; i < 65000; i++)
    rect(random() * 182 - 91, random() * 112 - 56, random() * 0.3, 0.06, i % 2 ? '#22293326' : '#ffffff17')
  // Bake contact and directional shadows into the deck texture.
  for (const p of [
    ...cover,
    ...places.flatMap(({ x, z }) =>
      sides.map((a) => ({ x: x + a * 7, z: z + Math.sign(z) * 13.48, w: 2.7, d: 3.48 })),
    ),
    ...sides.map((a) => ({ x: a * 81, z: 0, w: 10, d: 15 })),
  ]) {
    for (let j = 1; j < 8; j++)
      rect(p.x + j * 0.105, p.z - j * 0.105, p.w + 0.11 * j, p.d + 0.1 * j, '#04152610')
  }
  for (const s of sides) {
    for (const a of sides) {
      const x = s * 81,
        z = a * 20
      rect(x + 0.5, z - 0.6, 13, 6, '#15253870')
      for (let j = -7; j <= 7; j++) line(x + j, z - a * 3, x + j + 0.73, z - a * 4, 0.32, '#edbe61')
      for (let j = 0; j < 4; j++)
        line(s * (61 + j * 0.8), a * 33, s * (63 + j * 0.8), a * 35, 0.32, '#edc87a')
      line(55 * s, 5 * a, 55 * s, 29 * a, 0.22, '#fff0ca', [1.3, 1.25])
    }
    for (const z of lanes) {
      const x = 36 * s
      for (const k of sides) {
        const u = x + 7 * k
        for (let j = -3; j <= 3; j++) rect(u, z + j * 1.1, 0.95, 0.28, '#e1d2a6')
      }
    }
  }
  weather(c)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(
    new T.PlaneGeometry(4096 / 22, 2560 / 22),
    new T.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.87, metalness: 0.055 }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}
function water(map: T.Texture) {
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, deck: { value: map } },
    vertexShader: `
 varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec2 p;uniform float time;
 uniform sampler2D deck;
 float hash(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.545);}
 float noise(vec2 a){vec2 i=floor(a),u=fract(a);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 void main(){
 vec2 a=p*vec2(.34,.98);float t=time*.44;
 float n=noise(a+vec2(t,-t))*.46+noise(a*2.4-t)*.29+noise(a*5.+t)*.16+noise(a*10.-t)*.09;
 float w=noise(p*.105+t*.13);
 float ripple=noise(p*vec2(1.31,3.74)+vec2(t,-t)*1.3);
 float glint=pow(max(0.,1.-abs(n+.18*ripple-.86)*6.),3.);
 // Alpha mip levels give the reflected quay footprint at three scales.
 vec2 uv=.5+(p+vec2(n-.5,w-.5)*1.5)*vec2(22./4096.,22./2560.);
 float edge=1.-smoothstep(.49,.55,max(abs(uv.x-.5),abs(uv.y-.5)));
 float shelf=textureLod(deck,uv,8.).a*edge;
 float pier=textureLod(deck,uv,6.6).a*edge;
 float wall=textureLod(deck,uv,5.65).a*edge;
 float swell=noise(p*.047+vec2(.023*t,.09*t));
 float sun=pow(max(0.,1.-abs(p.x*.031+p.y*.018+.5+(w-.5)*.21)),3.);
 float wave=smoothstep(.55,.82,n);
 vec3 col=mix(vec3(.025,.115,.209),vec3(.062,.36,.435),swell*.63+n*.52+w*.17);
 col+=vec3(.008,.23,.205)*min(1.,shelf*2.6);
 col+=vec3(.13,.21,.215)*(wave+.2*w);
 col+=sun*(.028+vec3(.44,.43,.29)*smoothstep(.59,.83,n));
 col*=1.-.65*smoothstep(.12,.48,pier);
 float wash=sin(pier*24.-3.*t+n*7.+w*6.)*.5+.5;
 float foam=(smoothstep(.11,.38,pier)*(.26+wash*.64)+.28*wall)*smoothstep(.21,.68,n);
 col=mix(col,vec3(.77,1.,.97),foam);
 col+=vec3(.88,.91,.88)*smoothstep(.747,.838,n)*(.2+sun);

 // The outer moorings fall outside the painted ground plane.
 vec2 q=vec2(abs(abs(p.x)-98.)-4.5,abs(p.y-2.)-17.);
 float hull=max(q.x+max(0.,p.y-12.)*.44,q.y)+.86*(ripple-.5);
 col*=.44+.56*smoothstep(.4,3.9,hull);
 col+=vec3(.22,.43,.41)*(1.-smoothstep(.28,1.49,hull))*smoothstep(.13,.73,ripple);
 col+=vec3(1.,.93,.73)*glint*(.18+.47*sun);
 gl_FragColor=vec4(col,1.);
 }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(620, 450), mat)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -1.55
  return mesh
}
export function harbor(scene: T.Scene, b: Battle) {
  const floor = surface(),
    wet = water(floor.material.map!)
  floor.receiveShadow = true
  scene.add(wet, floor)
  // Moving cloud cover and a warm key light break up the industrial paving.
  floor.material.onBeforeCompile = (shader) => {
    shader.uniforms.tideTime = wet.material.uniforms.time
    shader.fragmentShader =
      'uniform float tideTime;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
     vec2 m=vMapUv*vec2(17.,10.)+vec2(-.048,.035)*tideTime;
     float cloud=smoothstep(-.5,1.7,sin(m.x+m.y*.59)+cos(m.y*1.7-.26*m.x)+.3*sin(m.y*3.2+m.x*2.4));
     diffuseColor.rgb*=mix(vec3(1.10,1.07,1.02),vec3(.66,.75,.9),.84*cloud);
    `,
      )
  }
  const k = new Kit(scene),
    box = k.box.bind(k)
  for (const poly of [...decks, octagon]) {
    for (let i = 0; i < poly.length; i++) {
      const [x, z] = poly[i],
        [u, v] = poly[(i + 1) % poly.length]
      k.beam([x, -0.95, z], [u, -0.95, v], 1.75, steel)
      k.beam([x, -0.29, z], [u, -0.29, v], 0.38, silver)
    }
  }
  const radars: T.Group[] = []
  for (const s of sides) {
    const x = -81 * s
    const mast = group(scene, x, 7.55, 0)
    radars.push(mast)
    const face = new Kit(mast)
    face.box(0, 0, 0, 3.71, 1, 0.36, ink)
    face.box(0, 0.06, 0.18, 3.6, 0.63, 0.11, silver)
    for (let j = -5; j <= 5; j++) face.box(j * 0.31, 0.06, 0.25, 0.16, 0.55, 0.07, steel)
    face.box(0, -0.29, 0.24, 3.38, 0.075, 0.06, sea)
    face.box(1.79, 0.53, 0, 0.16, 0.15, 0.2, 0xff3910)
    face.finish()
    for (const a of sides) {
      const z = 2.61 * a
      box(x - 1.11 * s, 5.45, z, 5.6, 0.27, 1.32, ink)
      box(x - 1.11 * s, 5.63, z, 5.44, 0.16, 1.21, silver)
      box(x - 1.57 * s, 5.76, z, 3.84, 0.13, 0.94, steel)
      for (let j = 0; j < 7; j++) box(x - 3.09 * s + j * s * 0.5, 5.87, z, 0.24, 0.12, 0.79, ink)
      box(x + 1.13 * s, 5.74, z, 0.62, 0.19, 1, paint(s))
      box(x - 4.02 * s, 4.27, a * 4.95, 1.73, 1.83, 2.16, ink)
      box(x - 4.02 * s, 5.3, a * 4.95, 1.77, 0.25, 2.18, paint(s))
      k.cyl(x - 4.02 * s, 5.56, a * 4.95, 0.72, 0.52, steel, true)
      k.cyl(x - 4.02 * s, 5.92, a * 4.95, 0.5, 0.35, ivory, true)
      for (let m = 0; m < 3; m++) {
        const u = x + (-2.96 + 2.92 * m) * s
        box(u, 1.14, 7.38 * a, 2.68, 1.67, 0.56, ink, 0, 0, -a * 0.18)
        box(u, 1.34, 7.64 * a, 2.52, 0.95, 0.25, steel, 0, 0, -a * 0.18)
        box(u, 1.68, 7.86 * a, 2.41, 0.13, 0.17, 0x64eaff)
        box(u, 1.96, 7.83 * a, 2.55, 0.21, 0.39, silver)
      }
    }
  }
  for (let x = -54; x < 56; x += 3) {
    for (const z of [28, 44]) {
      if (Math.abs(Math.abs(x) - 36) < 10 || (z === 28 && Math.abs(Math.abs(x) - 18) < 7)) continue
      if (x % 12 === 0) {
        box(x, 1.28, z, 0.36, 2.6, 0.4, ink)
        box(x, 2.67, z, 0.61, 0.32, 0.6, amber)
        box(x, 2.94, z, 0.44, 0.24, 0.44, 0xfff4aa)
      }
      box(x, 0.35, z, 0.22, 0.77, 0.22, steel)
      const out = z < 36 ? -1 : 1
      box(x, -0.23, z + 0.24 * out, 3.1, 0.5, 0.62, ink)
      box(x, -0.04, z + 0.32 * out, 2.84, 0.18, 0.61, silver)
      box(x, -0.41, z + 0.56 * out, 2.79, 0.11, 0.12, amber)
      k.beam([x - 1.26, -0.96, z + 0.22 * out], [x, -0.23, z + 0.54 * out], 0.13, silver)
      k.beam([x + 1.26, -0.96, z + 0.22 * out], [x, -0.23, z + 0.54 * out], 0.13, silver)
      box(x, 0.62, z, 3.15, 0.13, 0.14, silver)
      box(x, 0.84, z, 0.21, 0.14, 0.24, 0xfff4aa)
      if (x % 9 === 0) {
        box(x, -1.1, z, 1.7, 2.1, 1.45, steel)
        box(x, -0.3, z, 1.85, 0.32, 1.55, ivory)
      }
    }
    for (const z of [-48, -24]) {
      if (z === -48 && Math.abs(Math.abs(x) - 36) < 10) continue
      box(x, -0.71, z, 0.64, 1.6, 1.13, ink)
      box(x, 0.15, z, 0.54, 0.29, 0.6, amber)
    }
  }
  for (const c of cover) {
    const col = [0xca623a, 0x31658b, 0x839690, 0x337a81][Math.floor(Math.abs(c.x) / 6)],
      height = Math.abs(c.x) === 15 ? 3.5 : 1.95
    box(c.x, height / 2, c.z, 5, height, 2.6, col)
    for (const s of sides) {
      box(c.x + s * 2.42, height / 2, c.z, 0.12, height + 0.07, 2.68, steel)
      box(c.x, height, c.z + s * 1.2, 5, 0.1, 0.1, silver)
      box(c.x, height * 0.16, c.z + s * 1.34, 4.8, 0.11, 0.08, steel)
      box(c.x + 1.74, height * 0.72, c.z + s * 1.36, 0.83, 0.38, 0.08, ivory)
      box(c.x + 1.76, height * 0.72, c.z + s * 1.41, 0.6, 0.09, 0.05, ink)
      for (const a of sides)
        box(c.x + 2.44 * s, height * 0.52, c.z + 0.7 * a, 0.17, height * 0.89, 0.13, silver)
      for (let j = -5; j <= 5; j++)
        box(c.x + j * 0.38, height / 2, c.z + s * 1.31, 0.1, height - 0.18, 0.06, col)
    }
    for (let j = -6; j <= 6; j++) box(c.x + j * 0.34, height + 0.04, c.z, 0.12, 0.08, 2.15, col)
    box(c.x - 1.7, height + 0.1, c.z, 0.69, 0.04, 0.47, ivory)
  }
  for (const s of sides) {
    const x = 27 * s,
      z = -50
    box(x, -1, z, 6, 1.95, 6, steel)
    if (s === 1) box(0, -1, -54, 41, 1.5, 8, steel)
    for (const a of sides) {
      box(x + 2 * a, 0.6, z, 1.6, 1.2, 4.8, ink)
      k.beam([x + 2 * a, 0.4, z], [x + a * 0.9, 6.1, z], 0.65, amber)
      k.beam([x + a * 0.95, 6.4, z], [x, 11, z], 0.26, amber)
      k.beam([x, 10.8, z], [x, 7, z + a * 6], 0.105, steel)
    }
    box(x, 6, z, 4, 0.72, 4.5, steel)
    box(x, 6.91, z - 3.4, 3.6, 1.6, 3.5, amber)
    box(x, 7, z + 1.4, 1.3, 0.46, 15, amber)
    for (let j = -5; j < 8; j++) k.beam([x, 7, z + j], [x, 7.83, z + j + 1], 0.13, amber)
    box(x, 7.86, z + 1.4, 0.36, 0.16, 15, amber)
    box(x, 6.35, z + 3, 1.5, 1, 1.5, ink)
    box(x, 6.6, z + 3, 1.53, 0.4, 1.55, 0x66adb9)
    box(x, 4.8, z + 7, 0.08, 4, 0.08, ink)
    box(x, 2.8, z + 7, 2.3, 0.35, 0.6, amber)
    for (let j = 0; j < 4; j++) {
      const u = s * (4 + j * 5)
      box(u, 1.1, -54, 4.95, 3, 7, steel)
      box(u, 2.6, -54, 4.75, 0.16, 6.8, silver)
      for (let a = -2; a <= 2; a++) box(u + a * 0.86, 2.7, -54, 0.13, 0.1, 6, ivory)
      box(u, 1, -50.45, 3.75, 1.95, 0.1, ink)
      box(u, 2.16, -50.36, 3.3, 0.1, 0.13, 0xfff4aa)
    }
    // Layered CIC, armored shore batteries and shelter galleries.
    const hx = -81 * s,
      c = paint(s)
    for (let i = 0; i < 4; i++) {
      box(hx - s * i * 0.48, 1 + i * 1.16, 0, 10 - i * 1.5, 1.9, 15 - i * 2.8, i % 2 ? steel : silver)
      box(hx - s * i * 0.48, 1.71 + i * 1.16, 0, 10.2 - i * 1.5, 0.42, 15.3 - i * 2.8, i === 2 ? c : ink)
    }
    for (let j = -2; j <= 2; j++)
      for (const a of sides) {
        box(hx + 1.6 * j, 2.08, 5.94 * a, 1.3, 0.21, 1.28, ink)
        box(hx + 1.6 * j, 2.24, 5.94 * a, 1.04, 0.14, 1.14, silver)
        box(hx + 1.6 * j, 2.32, 5.94 * a, 0.72, 0.04, 0.88, steel)
        box(hx + 1.29 * j, 3.35, 4.48 * a, 1.06, 0.6, 0.21, ink)
        box(hx + 1.29 * j, 3.48, 4.6 * a, 0.98, 0.18, 0.06, 0x64eaff)
      }
    for (let j = -4; j <= 4; j++) box(hx + 3.15 * s, 4.45, j * 0.7, 0.41, 0.61, 0.43, steel)
    for (const a of sides)
      for (let i = 0; i < 3; i++) {
        const x = hx + 4.5 - i * 4,
          z = a * 20
        box(x, 2.32, z, 3.58, 0.12, 4.28, silver)
        for (let j = -2; j <= 2; j++) box(x, 2.46, z + 0.66 * j, 2.8, 0.17, 0.42, steel)
        box(x, 1, z - 2.5 * a, 3, 1.86, 0.2, ink)
        box(x, 1.73, z - 2.65 * a, 2.56, 0.18, 0.14, c)
      }
    k.cyl(hx, 5.7, 0, 2.1, 0.65, ink, true)
    k.cyl(hx, 6.1, 0, 1.7, 0.26, c)
    for (const a of sides) {
      box(hx, 6.55, a * 2.1, 0.13, 3.9, 0.13, steel)
      box(hx, 8.5, a * 2.1, 0.19, 0.19, 0.19, 0xff3910)
      for (let j = 0; j < 8; j++) box(hx + 3.7 * s, 3.23, (j - 3.5) * 1.05, 0.18, 0.48, 0.85, 0x64eaff)
      for (let j = 0; j < 3; j++) {
        box(hx + 4.5 - j * 4, 1, a * 20, 3.9, 2.1, 4.9, steel)
        box(hx + 4.5 - j * 4, 2.1, a * 20, 3.8, 0.22, 4.8, c)
      }
    }
    k.cyl(hx, 6.33, 0, 1.3, 0.34, steel, true)
    k.cyl(hx, 6.86, 0, 0.39, 1.14, silver)

    for (let j = -6; j < 7; j++) {
      const x = s * 88,
        z = j * 2.3
      box(x, 0.36, z, 0.55, 0.72, 0.24, steel)
      box(x, 0.79, z, 0.42, 0.12, 0.2, 0xfff4aa)
    }
    for (const p of places.filter((p) => p.x * s > 0)) {
      const sign = Math.sign(p.z)
      for (const a of sides) {
        const px = p.x + a * 7,
          pz = p.z + 13.48 * sign
        for (const du of sides) {
          box(px + du * 0.96, 1.54, pz, 0.2, 0.17, 3.21, steel)
          k.cyl(px + du * 0.91, 1.97, pz - 1.35 * sign, 0.16, 1.17, ivory)
          k.cyl(px + du * 0.91, 2.56, pz - 1.35 * sign, 0.16, 0.21, sea)
        }
        box(px, 0.7, pz, 2.6, 1.4, 3.48, steel)
        box(px, 1.45, pz, 2.68, 0.25, 3.46, silver)
        for (let i = -1; i <= 1; i++) box(px, 1.6, pz + i, 0.99, 0.12, 0.62, ink)
        box(px, 1.17, pz - 1.76 * sign, 2.41, 0.22, 0.15, sea)
      }
      for (const a of sides)
        for (let i = -3; i <= 3; i++) {
          box(p.x + i * 1.55, 0.06, p.z + 5.32 * a, 1.28, 0.12, 0.31, ink)
          box(p.x + i * 1.55, 0.137, p.z + 5.32 * a, 0.52, 0.05, 0.15, 0xfff4aa)
        }
    }
  }
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      const x = (30 + j * 4) * s
      box(x, 0.34, 21, 3.9, 0.68, 1.3, steel)
      box(x, 0.73, 21, 3.85, 0.14, 1.32, silver)
      for (let v = -1; v <= 1; v++) box(x + v, 0.85, 21, 0.64, 0.11, 0.86, ink)
    }
    for (let j = -2; j < 3; j++) {
      const x = 36 * s + j * 3
      box(x, 0.25, 51.68, 2.82, 0.55, 0.5, steel)
      box(x, 0.54, 51.68, 2.52, 0.15, 0.36, ivory)
    }
    for (const a of sides)
      for (let j = 0; j <= 9; j++) {
        const z = a * (1 + j * 2.32)
        box(s * 46, 0.14, z, 0.6, 0.37, 1.96, steel)
        if (j % 2 === 0) box(s * 46, 0.41, z, 0.33, 0.2, 0.46, 0xfff4aa)
      }
  }
  for (const p of docks)
    for (const a of sides) {
      box(p.x + a * 5.6, 0.28, p.z, 1, 0.6, 10, ink)
      for (let j = -4; j <= 4; j += 2)
        box(p.x + a * 5.6, 0.62, p.z + j, 0.83, 0.14, 0.78, j % 4 === 0 ? amber : ivory)
    }
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4,
      x = Math.sin(a) * 10.3,
      z = Math.cos(a) * 10.3
    box(x, 0.26, z, 3.2, 0.52, 0.9, steel, a)
    box(x, 0.58, z, 2, 0.13, 0.4, 0xfff4aa, a)
    box(x, -1, z, 3.6, 1.8, 2.6, ink, a)
  }
  dockyard(k)
  const animate = signals(scene, k, b)
  k.finish()
  scene.traverse((o) => {
    if (o instanceof T.InstancedMesh && o.material === finish) {
      o.castShadow = o.receiveShadow = true
    }
  })
  const towers = b.posts.map((p) => commandTower(scene, b, p))
  const core = ring(scene, 0, 0, 8, 0.34, amber)
  const lights = b.posts.map((p) => [
    ring(scene, p.x, p.z, 5.45, 0.15, ivory),
    ring(scene, p.x, p.pad.z, 4.2, 0.16, sea),
  ])
  return (time: number) => {
    radars.forEach((m, i) => (m.rotation.y = (i ? 1 : -1) * time * 0.93))
    animate(time)
    wet.material.uniforms.time.value = time
    core.material.color.setHex(
      b.phase === 'warning'
        ? 0xff8a20
        : b.phase === 'open'
          ? 0xffdc55
          : b.phase === 'idle'
            ? silver
            : paint(b.round.winner),
    )
    core.scale.setScalar(['warning', 'open'].includes(b.phase) ? 1 + 0.035 * Math.sin(time * 5) : 1)
    b.posts.forEach((p, i) => {
      towers[i](time)
      lights[i][0].material.color.setHex(p.under && Math.sin(time * 10) > 0 ? ivory : paint(p.owner))
      lights[i][1].material.color.setHex(p.jam ? 0xff5533 : p.link ? sea : steel)
    })
  }
}
