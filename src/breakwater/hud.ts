import { berth, landingTime, shuttle } from './shuttle'
import { squadHud } from '../squad-hud'
import { planSquad, SQUAD_SECONDS } from '../squad'
import { respawnSeconds } from '../match'
import { fitScreen, logicalRect, screenSize } from './screen'
import { Battle, Ace, Station, presets, rules } from './battle'
import { pt, decks, octagon, lanes, docks, origin, dist, laneName, type P } from './map'
import { tint } from './view'
import { renderBattleAlert } from '../battle-alert'
import { cooldownHUD, shiftHUD } from '../hud-state'
import { clamp } from './map'
import { shell } from './shell'
import { createHeroHealth, heroHealthPosition } from '../hero-health'
import type { View } from './view'
import { livePost, liveUnitCard, updateLiveMeter, updateLiveHQ, updateLiveCargo, slashes } from '../hud-clite'
const aliases: Record<string, string> = {
  prep: 'deckDialog',
  mini: 'radar',
  start: 'deckLaunch',
  pause: 'lab',
  up: 'upgrade',
  map: 'minimap',
  active: 'skill',
  special: 'missile',
}
export const el = (id: string) => document.getElementById(aliases[id] ?? id)!
export function mountHud() {
el('hud').outerHTML = shell
el('game').append(el('heroHud'))
el('armyHud').querySelector('.cl-res')!.append(el('mission'))
const updateSquad = squadHud(el('cargoCount'), el('drop') as HTMLButtonElement, el('loadState'))
const hints = document.querySelector('.battleKeys')!.innerHTML
function show(id: string, yes: boolean) {
  el(id).hidden = !yes
}
const clock = (n: number) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
function chart(b: Battle, full = false) {
  const canvas = el(full ? 'chart' : 'mini') as HTMLCanvasElement,
    c = canvas.getContext('2d')!,
    r = canvas.width / 180
  c.setTransform(r, 0, 0, r, 90 * r, 56 * r)
  c.fillStyle = '#092136'
  c.fillRect(-90, -56, 180, 112)
  const line = (x: number, z: number, u: number, v: number, w: number, col: string) => {
    c.strokeStyle = col
    c.lineWidth = w
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(u, v)
    c.stroke()
  }
  const dot = (p: P, r: number, color: string) => {
    c.beginPath()
    c.arc(p.x, p.z, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  const label = (p: P, str: string, color: string, size = 4) => {
    c.font = '900 ' + size + 'px Arial'
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(str, p.x, p.z)
  }
  for (let x = -90; x <= 90; x += 10) line(x, -56, x, 56, 0.2, '#244359')
  for (let z = -50; z <= 50; z += 10) line(-90, z, 90, z, 0.2, '#244359')
  for (const poly of [...decks, octagon.map(([x, z]) => [x + b.platform.x, z + b.platform.z])]) {
    c.fillStyle = '#455d6c'
    c.beginPath()
    for (const [x, z] of poly) c.lineTo(x, z)
    c.closePath()
    c.fill()
  }
  for (const z of lanes) {
    line(-55, z, 55, z, 9, '#263e50')
    for (const s of [-1, 1]) {
      line(55 * s, z, 55 * s, 0, 9, '#263e50')
      line(55 * s, z, 71 * s, z * 0.27, 9, '#263e50')
    }
    c.setLineDash([2, 1])
    line(-55, z, 55, z, 0.45, '#9bb3bb')
    c.setLineDash([])
    if (full) label(pt(0, z - 1.95), z === 36 ? 'S  /  BRIDGE' : 'N  /  QUAY', '#cedadd', 3.6)
  }
  for (const p of docks) line(p.x - 4, p.z * 0.84, p.x + 4, p.z * 0.84, 1.2, '#ffd37e')
  for (const t of b.fleets) {
    const { x } = t.hq
    c.fillStyle = tint(t.s)
    c.fillRect(x - 6, -12, 12, 24)
    label(t.hq, 'HQ', '#101b27', full ? 5 : 6)
  }
  for (const p of b.posts) {
    dot(p, full ? 6.5 : 5, tint(p.owner))
    dot(p, full ? 5.7 : 3.2, '#122337')
    if (full) label(p, p.key, tint(p.owner), 5)
    if (full || p.link) label(p.pad, '+', '#6ff6ca', 7)
  }
  // Keep the same B symbol on the minimap as the objective row.
  if (!full && (b.phase === 'warning' || b.phase === 'open')) {
    dot(b.platform, 13, '#ffca61')
    dot(b.platform, 11, '#172b3b')
  }
  dot(b.platform, 9, '#ffca61')
  dot(b.platform, 8, '#172b3b')
  label(b.platform, 'B', '#ffcf77', 9)
  if (full) {
    label(pt(0, 14), 'AIR ACCESS    /    00:55', '#f9ca78', 3.4)
    return
  }
  for (const u of b.troops) if (u.alive) dot(u, 0.99, tint(u.s))
  for (const o of b.aces)
    if (o.alive) {
      c.save()
      c.translate(o.x, o.z)
      c.rotate(-o.angle)
      c.beginPath()
      c.moveTo(0, 5)
      c.lineTo(-3, -3)
      c.lineTo(3, -3)
      c.closePath()
      c.strokeStyle = o === b.player ? 'white' : '#071626'
      c.lineWidth = 1.45
      c.stroke()
      c.fillStyle = o === b.player ? '#fff' : tint(o.s)
      c.fill()
      c.restore()
    }
  if (b.phase === 'route' && b.round.winner === 1) {
    for (const z of lanes) {
      const dock = berth(1, z)
      line(0, 0, dock.x, dock.z, 1.55, '#ffcc62')
      dot(dock, 5.2, '#ffcc62')
      label(dock, z < 0 ? 'N' : 'S', '#182033', 7)
    }
  }
  if (b.lev || (b.phase === 'landing' && landingTime(b) > 1.6)) {
    const p = b.lev ?? shuttle(b.round.winner, b.round.lane, landingTime(b)).cargo
    if (!b.lev) {
      const end = berth(b.round.winner, b.round.lane)
      line(p.x, p.z, end.x, end.z, 1.75, '#ffcc62')
      dot(end, 3.6, '#ffcc62')
    }

    dot(p, 5, tint(b.round.winner))
    label(p, 'L', '#111a28', 7)
  }
}
function prepare(b: Battle) {
  const cmd = b.role === 'commander'
  for (const [id, v] of Object.entries({ cmd, pilot: !cmd, vg: !b.player.heavy, bs: b.player.heavy }))
    el(id).classList.toggle('set', v)
  el('orders').textContent = cmd
    ? 'Manage production and airlift troops. Secure B, then pick a landing lane.'
    : 'Load and drop allied troops. Your AI commander produces units and chooses the landing lane.'
  el('lineup').innerHTML =
    '<div><b>WING　/　AI</b>' +
    b.ally.job.toUpperCase() +
    ' • ' +
    b.ally.frame.toUpperCase() +
    '</div><div><b>HOSTILE　/　AI × 2</b>' +
    b.aces[2].frame.toUpperCase() +
    ' C　+　' +
    b.aces[3].frame.toUpperCase() +
    ' P</div>'
  show('army', cmd)
  el('army').textContent =
    'ARMY　/　' +
    ['Balanced', 'Siege', 'Air cover'][b.deck] +
    '　·　' +
    b.fleets[0].cards.map((c) => c.icon).join(' · ') +
    '　›'
  el('help').textContent =
    'AUTO FIRE　 •　 LAND ON B FOR 8s TO CALL LEVIATHAN　 •　 CAPTURE BOTH STATIONS TO EXTEND SUPPLY'
  chart(b, true)
}
let marks: ReturnType<typeof createHeroHealth>[] = []
function layout() {
  const g = el('game'),
    touch =
      matchMedia('(pointer:coarse)').matches ||
      (navigator.maxTouchPoints > 0 && !matchMedia('(hover:hover)').matches)
  g.dataset.layout = touch ? 'touch' : 'desktop'
  g.classList.toggle('touch-layout', touch)
  g.classList.toggle('desktop-layout', !touch)
  fitScreen(touch)
}
// Keep the local pilot's production anchor invariant. Only other meters
// yield to nearby pilots, vertically, with a bounded change per second.
let lifts: number[] = []
let priority: number[] = []
function health(view: View, dt: number) {
  const stack: { x: number; y: number }[] = []
  const { b, cam, w, h } = view
  const separation = view.overview ? 14 : 28
  for (const i of priority) {
    const a = b.aces[i]
    const node = el('ace' + i)
    const { x, z } = view.rigs[i].presentation.pose
    const point = { x, z, y: a.floorY }
    marks[i](cam, point, a.form, w, h, a.hp, a.max, a.hero.level, true)
    if (node.hidden) {
      lifts[i] = 0
      continue
    }
    const pos = heroHealthPosition(cam, point, a.form, w, h)
    let lift = 0
    for (const other of stack) {
      const gap = pos.y - other.y
      if (Math.abs(pos.x - other.x) >= (view.overview ? 54 : 76) || Math.abs(gap) >= separation) continue
      // Near the top edge use the lower slot on the tactical map.
      if (view.overview && (gap > 0 || pos.y < h * 0.34)) lift = Math.min(lift, gap - separation)
      else lift = Math.max(lift, separation + gap)
    }
    lift = Math.min(lift, 32, Math.max(0, pos.y - 28))
    const delta = 155 * dt
    lifts[i] += clamp(lift - lifts[i], -delta, delta)
    if (a !== b.player) node.style.translate = '0 ' + -lifts[i] + 'px'
    stack.push({ x: pos.x, y: pos.y - lifts[i] })
  }
}
function setup(b: Battle) {
  const cmd = b.role === 'commander'
  for (const [id, key] of Object.entries({
    load: 'B',
    drop: 'A',
    transform: 'LB',
    missile: 'RT',
    skill: 'RB',
  })) {
    if (!el(id).querySelector('.pad-action-key'))
      el(id).insertAdjacentHTML(
        'beforeend',
        '<span class="pad-key pad-action-key" data-pad-key="' + key + '">' + key + '</span>',
      )
  }
  const respawn = el('respawnHud')
  respawn.dataset.frame = b.frame
  respawn.style.setProperty(
    '--frame-icon',
    'url("' + new URL(import.meta.env.BASE_URL + 'ui/clite/land.webp', document.baseURI).href + '")',
  )
  el('heroHud').querySelector('.cl-live-hero')!.append(respawn)
  el('game').dataset.role = b.role
  el('game').dataset.playerFrame = b.frame
  el('missile').querySelector('.salvoAimGuide')?.remove()
  if (b.player.heavy)
    el('missile').insertAdjacentHTML(
      'beforeend',
      '<span class="salvoAimGuide" hidden aria-hidden="true"><i></i></span>',
    )
  el('statusMode').textContent = b.role.toUpperCase()
  el('worldLabels').replaceChildren()
  lifts = b.aces.map(() => 0)
  priority = b.aces
    .map((_, i) => i)
    .sort((i, j) => Number(b.aces[j] === b.player) - Number(b.aces[i] === b.player))
  marks = b.aces.map((a, i) => {
    const n = document.createElement('div')
    n.id = 'ace' + i
    el('worldLabels').append(n)
    const update = createHeroHealth(n, a.s < 0, a.frame)
    n.dataset.callsign = a === b.player ? 'YOU' : a === b.ally ? 'WING' : a.job === 'pilot' ? 'P' : 'C'
    return update
  })
  const portrait = el('heroHud').querySelector('img')!
  portrait.src = b.player.heavy ? './comms/vf02/helmet.png' : './ui/clite/land.webp'
  portrait.alt = b.frame
  el('armyHud').hidden = false
  el('armyHud').classList.remove('detailsOpen')
  for (const id of ['load', 'drop']) show(id, true)
  document.querySelector('.battleKeys')!.innerHTML = cmd
    ? hints
    : '<kbd>LMB / C</kbd> Load · <kbd>E</kbd> Drop · <kbd>RMB / F</kbd> Hold and release · <kbd>G</kbd> Skill · <kbd>Q</kbd> Upgrade'
  el('cards').innerHTML = cmd
    ? b.fleets[0].cards
        .map((c, i) =>
          liveUnitCard(
            { id: c.id, name: c.name, short: c.icon, cost: c.cost, url: '', count: 0, stock: 0, on: true },
            i + 1,
          ),
        )
        .join('')
    : ''
  const event = el('event')
  el('postHud').innerHTML =
    slashes() +
    b.posts
      .slice()
      .sort((a, c) => a.z - c.z || a.x - c.x)
      .map(
        (p) =>
          '<div class="postChip" id="post' + p.key + '">' + livePost(p.key) + '<span></span><em></em></div>',
      )
      .join('') +
    slashes()
  el('postHud').querySelectorAll('.postChip')[2].before(event)
}
function objective(b: Battle): [string, P] {
  const s = b.player,
    hq = b.fleets[0].hq
  if (b.phase === 'route' && b.round.winner === 1) return ['SELECT LANDING', origin]
  if (b.time - b.fleets[0].lastHit < 4) return ['DEFEND HQ', hq]
  if (s.hp < s.max * 0.32)
    return [
      'REPAIR',
      [hq, ...b.posts.filter((p) => p.link && p.owner === 1 && !p.jam).map((p) => p.pad)].sort(
        (a, c) => dist(a, s) - dist(c, s),
      )[0],
    ]
  if (b.lev) return [b.lev.s === 1 ? 'ESCORT' : 'INTERCEPT', b.lev]
  if (b.phase === 'landing')
    return [b.round.winner === 1 ? 'ESCORT' : 'INTERCEPT', berth(b.round.winner, b.round.lane)]
  if (b.phase === 'open' || b.phase === 'warning') {
    if (s.air || dist(s, origin) > 8) return [s.air ? 'LAND ON B' : 'ENTER RING', origin]
    const contested = b.aces.some((o) => o.s === -1 && o.alive && !o.air && dist(o, origin) <= 8)
    return [contested ? 'CLEAR B' : 'HOLD B', origin]
  }
  const p = b.posts
    .filter((q) => q.owner !== 1 || q.under)
    .sort(
      (a, c) =>
        Number(c.under && c.owner === 1) - Number(a.under && a.owner === 1) || dist(a, s) - dist(c, s),
    )[0]
  return p
    ? [(p.owner === 1 ? 'DEFEND ' : p.owner === -1 ? 'CUT ' : 'COVER ') + p.key, p]
    : ['STRIKE HQ', b.fleets[1].hq]
}
const text = (id: string, v: string | number) => {
  const n = el(id)
  if (n.textContent !== String(v)) n.textContent = String(v)
}
function action(id: string, state: string, progress: number, message: string) {
  const btn = el(id)
  btn.dataset.state = state
  btn.style.setProperty('--cooldown', Math.round(progress * 100) + '%')
  text('action-' + id + 'State', message)
}
function hud(b: Battle, pad: boolean, overview = false) {
  const p = b.player,
    cmd = p.job === 'commander',
    t = b.fleets[0],
    a = b.ally,
    h = p.hero,
    m = b.match,
    r = b.round
  el('game').dataset.gamepad = String(pad)
  show('padChoiceHelp', pad)
  el('matchHud').classList.toggle(
    'hqAlert',
    renderBattleAlert(
      el('battleAlert'),
      b.time - t.lastHit < 2.5 ? { text: 'HQ UNDER FIRE', kind: 'hq', hq: true } : null,
      t.stand,
      t.ready,
    ),
  )
  text('heroLevel', 'LV. ' + h.level)
  text('heroXpText', h.next ? Math.floor(h.xp) + '/' + h.next : 'MAX')
  updateLiveMeter(el('heroXp'), h.progress)
  const track = el('heroBuildTrack')
  if (track.dataset.build !== String(h.level)) {
    track.dataset.build = String(h.level)
    track.innerHTML = Array.from(
      { length: 5 },
      (_, i) => '<span class="build-pip" data-branch="' + (h.chosen[i]?.branch ?? 'empty') + '"></span>',
    ).join('')
  }
  const up = el('upgrade') as HTMLButtonElement
  up.disabled = !h.offers.length
  up.classList.toggle('available', !up.disabled)
  const speed = Math.hypot(p.vx, p.vz)
  text('speed', Math.round(speed))
  text('hp', Math.ceil(p.hp) + '/' + p.max)
  text('kills', p.kills)
  text('alt', p.floorY.toFixed(1))
  el('hpbar').style.width = (p.hp / p.max) * 100 + '%'
  el('speedbar').style.width = clamp(speed / 18) * 100 + '%'
  text('mode', !p.alive ? 'STANDBY' : p.air ? 'FLIGHT MODE' : 'MECH MODE')
  text('blueHp', Math.ceil(m.blue))
  text('orangeHp', Math.ceil(m.orange))
  text('matchTime', clock(Math.ceil(420 - b.time)))
  updateLiveHQ(el('blueBar'), m.blue, 800)
  updateLiveHQ(el('orangeBar'), m.orange, 800)
  for (const q of b.posts) {
    const n = el('post' + q.key),
      mark = n.querySelector<HTMLElement>('.cl-post')!
    n.dataset.owner = q.owner === 1 ? 'blue' : q.owner ? 'orange' : 'neutral'
    n.dataset.cut = String(!!q.owner && !q.link)
    n.dataset.contested = String(q.under)
    n.dataset.link = String(q.link)
    mark.style.setProperty('--post', tint(q.owner))
    mark.classList.toggle('contested', q.under)
    mark.querySelector('i')!.style.width = Math.abs(q.meter) * 100 + '%'
    const status = !q.owner
      ? 'NEUTRAL'
      : q.under
        ? 'ATTACK'
        : q.link
          ? 'LINKED'
          : q.safe < 12
            ? Math.ceil(12 - q.safe) + 's'
            : 'CUT'
    n.querySelector(':scope>span')!.textContent = status
    n.querySelector('em')!.textContent = q.z < 0 ? 'QUAY' : 'BRIDGE'
    n.dataset.linkLabel = status
  }
  const v = b.lev,
    left = Math.max(0, Math.ceil(b.until - b.time)),
    picking = cmd && b.phase === 'route' && r.winner === 1
  const event = el('event')
  const owner = v?.s ?? (b.phase === 'landing' || b.phase === 'route' ? r.winner : 0)
  const lane = (v?.lane ?? r.lane) < 0 ? 'N' : 'S'
  const offline = b.next + 10 > 420
  const countdown = Math.max(0, Math.ceil(b.next + 10 - b.time))
  const value = v
    ? v.charge
      ? '!' + v.charge.toFixed(1)
      : String(Math.ceil(v.hp))
    : b.phase === 'idle'
      ? offline
        ? 'OFF'
        : clock(countdown)
      : b.phase === 'warning'
        ? 'IN ' + left + 's'
        : b.phase === 'open'
          ? left + 's'
          : b.phase === 'route'
            ? 'AUTO ' + left
            : lane + ' ' + left + 's'
  event.dataset.phase = b.phase
  event.dataset.owner = String(owner)
  event.dataset.urgent = String(!!v?.charge || b.phase === 'warning' || (b.phase === 'open' && left <= 5))
  text('bwKey', v ? 'L·' + lane : 'B')
  text('bwTime', value)
  for (const index of [0, 1]) {
    const ratio = v ? v.hp / v.max : b.phase === 'open' ? r.progress[index] / 8 : 0
    el('bwMeter' + index).style.transform = 'scaleX(' + clamp(ratio) + ')'
  }
  const detail = v
    ? (v.s === 1 ? 'ESCORT' : 'INTERCEPT') + ' · ' + laneName(v.lane) + ' · ' + Math.ceil(v.hp) + ' HP'
    : b.phase === 'open'
      ? 'B OPEN · ' + left + 's · BLUE ' + r.progress[0].toFixed(1) + ' / ORANGE ' + r.progress[1].toFixed(1)
      : b.phase === 'landing'
        ? (owner === 1 ? 'ALLY' : 'ENEMY') + ' · ' + laneName(r.lane) + ' · ' + left + 's'
        : b.phase === 'route'
          ? 'B SECURED · AUTO ' + left + 's'
          : offline && b.phase === 'idle'
            ? 'B OFFLINE'
            : 'B OPENS IN ' + (b.phase === 'warning' ? left + 's' : clock(countdown))
  event.setAttribute('aria-label', detail)
  event.title = detail
  show('bwIntel', picking)
  el('game').dataset.overview = String(overview)
  show('choice', picking)
  if (picking) {
    el('bwIntel').style.bottom = screenSize.height - logicalRect(el('armyHud')).top + 5 + 'px'
    const touch = el('game').dataset.layout === 'touch'
    text('northKey', pad ? 'D-PAD ↑' : touch ? 'TAP' : 'N')
    text('southKey', pad ? 'D-PAD ↓' : touch ? 'TAP' : 'J')
  } else el('bwIntel').style.bottom = ''
  const [task, goal] = objective(b)
  const dir = Math.round(Math.atan2(goal.z - p.z, goal.x - p.x) / (Math.PI / 4) + 8) % 8
  const distance = Math.round(dist(p, goal))
  if (overview && !picking) {
    text('bwTask', 'WING ' + (a.alive ? Math.ceil(a.hp) + ' HP' : 'DOWN'))
    text('bwRange', a.alive ? a.intent : Math.ceil(a.timer) + 's')
  } else {
    text('bwTask', picking ? 'LANDING' : !p.alive ? (a.alive ? 'WING CAM' : 'HQ CAM') : task)
    text(
      'bwRange',
      picking
        ? 'PICK LANE'
        : !p.alive || distance < 3
          ? ''
          : ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][dir] + ' ' + distance + ' m',
    )
  }
  const padId = p.repair && b.posts.find((q) => dist(p, q.pad) <= rules.pad)
  const formed =
    t.squad.active && t.squad.seconds > SQUAD_SECONDS - 2
      ? (t.squadLead === p ? 'SQUAD FORMED' : 'WING SQUAD') + ' · ' + t.squad.active.name
      : ''
  const info = picking
    ? ''
    : b.expires > b.time && (b.priority > 1 || !formed)
      ? b.message
      : formed ||
        (p.alive && p.repair
          ? padId
            ? '✚ ' + padId.key + ' · +' + rules.repair + ' HP/s'
            : '✚ HQ SERVICE · +18 HP/s'
          : '')
  show('serviceFeedback', !!info)
  text('message', info)
  text('credits', Math.floor(t.cash))
  text('income', '+' + t.income + '/s')
  text('cargoValue', p.bay.length + ' / ' + p.capacity)
  updateLiveCargo(el('liveCargoPips'), p.bay.length, p.capacity)
  text('production', t.jobs.map((j) => j.card.icon + ' ' + j.remaining.toFixed(1)).join(' · ') || 'IDLE')
  text(
    'readySlots',
    t.stand.holding ? 'LAST STAND × ' + t.ready.length : t.ready.length ? 'EXIT BLOCKED' : 'AUTO DISPATCH',
  )
  text('cargoSlots', p.bay.map((u) => u.card.icon).join(' • ') || 'EMPTY')
  const cargo = p.bay.map((u) => u.card)
  const canDrop = p.alive && !p.down && !p.form && cargo.length > 0 && b.canDrop(p)
  updateSquad(
    {
      squad: t.squad,
      squadPreview:
        cargo.length >= 3 ? planSquad(cargo, new Map(p.bay.map((unit, index) => [index, unit]))) : null,
      spentSlots: p.bay.flatMap((unit, index) => (unit.squadUsed ? [index] : [])),
      cargo,
      capacity: p.capacity,
    },
    true,
    canDrop,
  )
  text('forceCount', 'FIELD ' + b.troops.filter((u) => u.s === 1 && !u.carried).length)
  if (cmd)
    t.cards.forEach((c, i) => {
      const btn = el('cards').children[i] as HTMLElement
      btn.setAttribute('aria-pressed', String(t.auto[i]))
      btn.querySelector('.cl-on')!.textContent = t.auto[i] ? 'ON' : 'OFF'
      btn.querySelector('.unitCount')!.textContent = String(
        b.troops.filter((u) => u.s === 1 && u.card === c && !u.carried).length,
      )
      btn.dataset.queued = t.jobs.some((j) => j.card === c) ? '1' : ''
    })
  action(
    'load',
    !p.alive || p.form || p.bay.length >= p.capacity ? 'blocked' : 'ready',
    0,
    p.bay.length + '/' + p.capacity,
  )
  action('drop', canDrop ? 'ready' : 'blocked', 0, p.bay.length ? 'DROP' : 'EMPTY')
  const shift = shiftHUD(p.down, p.form, p.alive, b.canLand(p))
  action('transform', p.salvo ? 'blocked' : shift.state, shift.progress, p.salvo ? 'SALVO' : shift.text)
  el('transform').setAttribute('aria-pressed', String(p.down))
  el('transform').setAttribute('aria-label', p.down ? 'Take off' : 'Land and transform')
  el('transform').querySelector('.hudIcon')!.className = 'hudIcon icon-' + (p.down ? 'flight' : 'land')
  el('transform').querySelector('small')!.textContent = p.down ? 'FLY' : 'LAND'
  const skill = cooldownHUD(
    h.missileCooldown,
    p.heavy ? h.bastionSalvoInterval : h.missileInterval,
    (p.heavy && p.air) || !p.alive,
    !!p.focus,
  )
  const lock = p.scan.state,
    full = lock.locked.length === lock.capacity
  el('missile').dataset.lockCount = String(p.locks.length)
  el('missile').dataset.lockState = p.salvo || full ? 'full' : lock.active ? 'searching' : 'idle'
  el('missile').setAttribute('aria-pressed', String(!!(p.focus || p.salvo)))
  text('missileLabel', p.heavy ? 'FULL SALVO' : 'MISSILE')
  action(
    'missile',
    p.salvo ? 'active' : skill.state,
    p.salvo
      ? p.salvo / 2.4
      : p.barrage.preparing
        ? p.barrage.charge
        : lock.active
          ? (p.locks.length + lock.progress) / lock.capacity
          : skill.progress,
    p.salvo ? 'FIRING' : p.focus ? (p.heavy ? 'AIM' : p.locks.length + ' LOCK') : skill.text,
  )
  text(
    'missileBadge',
    p.salvo
      ? p.salvo.toFixed(1) + 's'
      : h.missileCooldown
        ? h.missileCooldown.toFixed(1)
        : p.heavy
          ? ''
          : p.focus
            ? p.locks.length + '×'
            : h.missileProfile.targets + '×' + h.missileProfile.perTarget,
  )
  show('skill', !!h.active)
  if (h.active) {
    text('skillLabel', 'REPAIR')
    action(
      'skill',
      h.cooldown ? 'cooling' : 'ready',
      h.cooldown / 20,
      h.cooldown ? Math.ceil(h.cooldown) + 's' : 'READY',
    )
  }
  show('respawnHud', !p.alive)
  if (!p.alive) {
    const duration = respawnSeconds(p.hero.level),
      timer = el('respawnHud')
    timer.querySelector('b')!.textContent = (Math.ceil(p.timer * 10) / 10).toFixed(1)
    timer.style.setProperty('--duration', String(duration))
    timer.style.setProperty('--ready', String(1 - p.timer / duration))
  }
  chart(b)
}
return {health,layout,prepare,hud,setup,show,clock}
}
