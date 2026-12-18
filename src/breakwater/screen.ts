import { landscapeSurface } from '../immersive'

export const screenSize = {
  width: innerWidth,
  height: innerHeight,
  rotated: false,
  scale: 1,
  left: 0,
  top: 0,
}

export function fitScreen(touch: boolean) {
  const viewport = window.visualViewport
  const w = viewport?.width || innerWidth,
    h = viewport?.height || innerHeight
  if (w <= 0 || h <= 0) return
  // Pinching shrinks the visual viewport in CSS pixels. Keep a single landscape
  // coordinate space for the camera, HUD and input, then fit it to the visible box.
  const zoom = touch ? Math.max(1, viewport?.scale || 1, 660 / Math.max(w, h)) : 1
  const left = touch ? viewport?.offsetLeft || 0 : 0,
    top = touch ? viewport?.offsetTop || 0 : 0
  const surface = landscapeSurface(Math.round(w * zoom), Math.round(h * zoom), touch)
  Object.assign(screenSize, surface, { scale: 1 / zoom, left, top })
  const app = document.getElementById('app')!
  app.dataset.rotation = surface.rotated ? 'clockwise' : 'native'
  app.style.setProperty('--rotation-shift', w + 'px')
  app.style.transform = touch
    ? `translate(${left + (surface.rotated ? w : 0)}px, ${top}px) scale(${screenSize.scale})${surface.rotated ? ' rotate(90deg)' : ''}`
    : ''
  const root = document.documentElement.style
  root.setProperty('--view-w', surface.width + 'px')
  root.setProperty('--view-h', surface.height + 'px')
}

export function logicalRect(node: Element) {
  const r = node.getBoundingClientRect()
  if (!r.width) return r
  const { scale, left, top, height, rotated } = screenSize
  return rotated
    ? new DOMRect((r.top - top) / scale, height - (r.right - left) / scale, r.height / scale, r.width / scale)
    : new DOMRect((r.left - left) / scale, (r.top - top) / scale, r.width / scale, r.height / scale)
}
