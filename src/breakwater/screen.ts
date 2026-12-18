import { landscapeSurface } from '../immersive'

export const screenSize = { width: innerWidth, height: innerHeight, rotated: false }
export function fitScreen(touch: boolean) {
  const w = Math.round(window.visualViewport?.width || innerWidth),
    h = Math.round(window.visualViewport?.height || innerHeight)
  const app = document.getElementById('app')!
  Object.assign(screenSize, landscapeSurface(w, h, touch))
  app.dataset.rotation = screenSize.rotated ? 'clockwise' : 'native'
  app.style.setProperty('--rotation-shift', w + 'px')
  const root = document.documentElement.style
  root.setProperty('--view-w', screenSize.width + 'px')
  root.setProperty('--view-h', screenSize.height + 'px')
}
export function logicalRect(node: Element) {
  const r = node.getBoundingClientRect()
  return screenSize.rotated && r.width
    ? new DOMRect(r.top, screenSize.height - r.right, r.height, r.width)
    : r
}
