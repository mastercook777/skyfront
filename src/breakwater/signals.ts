import * as T from 'three'
import { sides } from './map'
import type { Battle } from './battle'
import type { Kit } from './port'

// The capture volume is hollow, preserving line of sight through the center.
export function signals(scene: T.Scene, k: Kit, b: Battle) {
  const wall = new T.Mesh(
    new T.CylinderGeometry(7.89, 7.89, 3.15, 96, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { t: { value: 0 }, color: { value: new T.Color() } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; uniform float t; uniform vec3 color;
 void main(){
 float sweep=smoothstep(.65,1.,fract(v.x*4.-.54*t));
 float scan=1.-smoothstep(.0,.035,abs(v.y-fract(t*.73)));
 float gate=step(.68,fract(v.x*24.));
 float a=pow(1.-v.y,2.)*(.16+.48*sweep+scan*.65+gate*.12);
 gl_FragColor=vec4(color,a);
 }`,
    }),
  )
  wall.position.y = 1.66
  scene.add(wall)
  const rotors: T.Group[] = []
  const blade = new T.ConeGeometry(0.61, 10, 6),
    paint = new T.MeshStandardMaterial({ color: 0xd2dfdf })
  // The wind farm is outside the flight boundary. Stagger the rotors so
  // that the minute hand of each hub is independent of the battle clock.
  for (const s of sides)
    for (const j of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = s * (6 + i * 19),
          z = j * (i % 2 ? 79 : 72),
          h = 11 + i * 1.45
        k.cyl(x, -0.18, z, 2.45, 2.86, 0x314055, true)
        k.cyl(x, 1.64, z, 1.81, 1.32, 0xee8537, true)
        k.cyl(x, h * 0.5 + 1, z, 0.79, h, 0xdee1d4, true)
        k.box(x, h + 1, z, 1.8, 1.66, 3.2, 0xb3c3bf)
        k.box(x, h + 2, z, 0.37, 0.41, 0.37, 0xff3910)
        k.cyl(x, h + 1, z + 1.69, 0.91, 0.95, 0xea6936, true, Math.PI / 2)
        const rotor = new T.Group()
        rotor.position.set(x, h + 1, z + 2)
        rotor.scale.set(1, 1, 0.38)
        for (let j = 0; j < 3; j++) {
          const m = new T.Mesh(blade, paint)
          m.rotation.z = (2 * Math.PI * j) / 3
          m.position.set(-5 * Math.sin(m.rotation.z), 5 * Math.cos(m.rotation.z), 0)
          rotor.add(m)
        }
        scene.add(rotor)
        rotors.push(rotor)
      }
  return (time: number) => {
    wall.visible = b.phase === 'warning' || b.phase === 'open'
    wall.material.uniforms.t.value = time
    wall.material.uniforms.color.value.setHex(b.phase === 'warning' ? 0xff510f : 0xffc34c)
    rotors.forEach((o, i) => (o.rotation.z = i * 2.64 + time * (0.43 + 0.055 * (i % 4))))
  }
}
// Soft contact shadow for convoy units. Airframe silhouettes use a second
// atlas tile, which follows heading and folds down to the feet during landing.
export function footprint(heavy?: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  c.translate(64, 64)
  if (heavy === undefined) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.54, '#ffffffb0')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(-64, -64, 128, 128)
  } else {
    c.filter = 'blur(3px)'
    c.fillStyle = 'white'
    const p = new Path2D()
    for (const s of sides) {
      const vertices = heavy
        ? [
            [0, 45],
            [13, 45],
            [16, 27],
            [52, 13],
            [57, -16],
            [27, -12],
            [24, -39],
            [10, -50],
            [0, -42],
          ]
        : [
            [0, 56],
            [10, 24],
            [49, -7],
            [51, -15],
            [26, -12],
            [25, -37],
            [32, -45],
            [7, -48],
            [0, -39],
          ]
      p.moveTo(0, 0)
      for (const [x, z] of vertices) p.lineTo(s * x, z)
      p.closePath()
    }
    c.fill(p)
  }
  return new T.CanvasTexture(canvas)
}
