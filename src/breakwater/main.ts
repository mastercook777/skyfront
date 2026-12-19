import { logicalDelta, stickVector } from '../immersive'
import { screenSize } from './screen'
import { Debrief } from '../debrief'
import { cardArt } from '../hero-icons'
import * as T from 'three'
import { SceneScope } from '../scene-scope'
import { sceneCanvas } from '../scene-webgl'
import { PadInput, padKeys as K, connectedPad, padFocus, padConfirm, padClearSelection } from '../gamepad'
import { PILOT_TICK } from '../sim'
import { salvoDragHeading } from '../bastion/full-salvo'
import { Battle, controls, type Job } from './battle'
import { clamp, dist, pt, laneName } from './map'
import { mountHud, el } from './hud'
import { View } from './view'
import { LiveComms } from '../live-comms'
import { productionCommsProfile } from '../comms-profile'
import { battleAudio } from '../audio'
import { Radio } from './audio'
import type { HeroFrame } from '../hero'
import {harborHref,parseHarbor,newSeed} from '../operation'
import {canCapture} from '../capture'
import {transitionTo,revealScene} from '../scene-transit'
import {LIVE_END,LIVE_REVEAL} from '../live-entry-pose'
import {prepareHarborTrack,HARBOR_MUSIC_LEVEL} from './music'

export async function mountBreakwater(scope:SceneScope,route:URL,createLabRadio?:()=>Radio){
const {health,layout,prepare,hud,setup,show,clock}=mountHud()
const params=route.searchParams
const mission=scope.runtime?parseHarbor(params):null
if(scope.runtime&&!mission)throw Error('Invalid Breakwater sortie')
const linked=scope.runtime&&!!mission
const link=scope.departureLink
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let displayLost=false, leaving=false,confirming=false
const returnHub=(edit=false)=>{
  if(leaving)return
  leaving=true
  transitionTo(edit?'./hangar.html?view=operation&loadout=1':'./hangar.html')
}
let role: Job = params.get('role') === 'pilot' ? 'pilot' : 'commander',
  frame: HeroFrame = link?.frame??mission?.frame??'vanguard',
  deck = 0
let seed = mission?.seed??newSeed()
let debrief: Debrief | undefined
let comms: LiveComms | undefined, voiceScope: SceneScope | undefined
function syncVoice() {
  comms?.setMix(!!radio && !radio.mute && state === 'live', radio?.level ?? 0)
}
const pad = new PadInput(),
  keys = new Set<string>()
type State = 'prep' | 'loading' | 'entry' | 'live' | 'pause' | 'upgrade' | 'end' | 'error'
let state: State = 'prep',
  b: Battle,
  view: View | undefined,
  gl: T.WebGLRenderer | undefined,
  radio: Radio | undefined
let fps = 60
let last = 0,
  acc = 0,
  entry = 0,
  refresh = 0,
  map = false,
  usePad = false,
  production = false,
  card = 0
let joy = pt(0, 0),
  stick = -1,
  loadingPointer = -1,
  aim = -1,
  anchor = pt(0, 0),
  input = controls(),
  raf = 0
const button = (id: string, fn: () => void) => {
  el(id).onclick = fn
}
let pendingLoad = false
const aimRay = new T.Raycaster()
const aimPlane = new T.Plane(new T.Vector3(0, 1, 0), 0)
const aimHit = new T.Vector3()
let cursor: T.Vector2 | undefined
function aimAtCursor() {
  if (!cursor || !view) return
  aimRay.setFromCamera(cursor, view.cam)
  if (aimRay.ray.intersectPlane(aimPlane, aimHit) && dist(aimHit, b.player) > 0.4)
    input.aim = Math.atan2(aimHit.x - b.player.x, aimHit.z - b.player.z)
}
type Trigger = 'keyboard' | 'pointer' | 'pad'
let trigger: Trigger | undefined
function beginFire(source: Trigger) {
  if (trigger || (b.player.heavy && !b.player.salvoReady)) return false
  trigger = source
  input.fire = true
  return true
}
function endFire(source: Trigger, release = true) {
  if (trigger !== source) return
  trigger = undefined
  input.fire = false
  input.release = release
  if (source === 'pointer') {
    aim = -1
    cursor = undefined
    const guide = el('missile').querySelector<HTMLElement>('.salvoAimGuide')
    if (guide) guide.hidden = true
  }
}
function clear() {
  trigger = undefined
  cursor = undefined
  pendingLoad = false
  keys.clear()
  const guide = document.querySelector<HTMLElement>('.salvoAimGuide')
  if (guide) guide.hidden = true
  input = controls()
  stick = aim = loadingPointer = -1
  joy = pt(0, 0)
  el('knob').style.transform = 'translate(0px,0px)'
  pad.reset()
  production = false
  el('game').classList.remove('pad-army')
  padClearSelection(el('game'))
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
const warmingHUD = new Set<HTMLElement>()
function phase(next: State) {
  if (next === 'loading' || next === 'entry') {
    for (const node of document.querySelectorAll<HTMLElement>(
      '#game > :not(#deckDialog,#viewport,#brief,#modal)',
    )) {
      if (!node.inert) {
        node.inert = true
        warmingHUD.add(node)
      }
    }
  } else {
    for (const node of warmingHUD) node.inert = false
    warmingHUD.clear()
  }
  state = next
  syncVoice()
  clear()
  last = performance.now()
  show('prep', !linked&&(next === 'prep' || next === 'loading'))
  show('brief', !linked&&next === 'entry')
  show('matchEnd', next === 'end')
  show('heroChoices', next === 'upgrade')
  show('modal', ['pause', 'error'].includes(next))
  document.body.dataset.state = state
  el('game').dataset.sortiePhase=state==='live'?'playing':state==='entry'?'live-entry':state
}
function configure() {
  b = new Battle(role, frame, seed, role === 'pilot' ? 0 : deck,'normal',mission?.cards)
  if(linked)return
  prepare(b)
  const url = new URL(location.href)
  url.searchParams.set('role', role)
  history.replaceState(null, '', url)
}
for (const [id, fn] of Object.entries<() => void>({
  cmd: () => (role = 'commander' as const),
  pilot: () => (role = 'pilot' as const),
  vg: () => (frame = 'vanguard' as const),
  bs: () => (frame = 'bastion' as const),
  army: () => (deck = (deck + 1) % 3),
})) {
  button(id, () => {
    if (state === 'prep') {
      fn()
      configure()
    }
  })
}
function dispose() {
  debrief?.reset()
  debrief = undefined
  el('matchEnd').querySelector('.transmission')?.remove()
  view?.dispose()
  view = undefined
  gl?.dispose()
  gl = undefined
  voiceScope?.dispose()
  voiceScope = undefined
  comms = undefined
  radio?.close()
  radio = undefined
}
function back() {
  if(linked){returnHub();return}
  dispose()
  seed = (seed + 17) % 999999
  configure()
  phase('prep')
}
function dialog(title: string, html: string) {
  el('modal').innerHTML =
    '<div class="dialog"><div class="cap">SKYFRONT　 /　 BREAKWATER <i>' +
    document.querySelector('header small')!.textContent!.split('•')[1] +
    '</i></div><h2>' +
    title +
    '</h2>' +
    html +
    '</div>'
  if (usePad) padFocus(el('modal'), 0)
}
function fail(e: unknown) {
  console.error(e)
  dispose()
  phase('error')
  revealScene()
  dialog(
    'SORTIE INTERRUPTED',
    '<p>Graphics initialization failed. Retry when the device is ready.</p><button id="retry">RETRY</button><button id="back">RETURN TO BRIEFING</button>',
  )
  if(linked)el('back').textContent='RETURN TO HUB'
  button('retry', () => void start())
  button('back', back)
}
async function start() {
  if (!['prep', 'end', 'error'].includes(state)) return
  if(state==='end'&&!mission)seed=newSeed(seed)
  phase('loading')
  el('start').textContent = 'LAUNCHING…'
  map = false
  acc = refresh = 0
  try {
    debrief?.reset()
    debrief = undefined
    el('matchEnd').querySelector('.transmission')?.remove()
    view?.dispose()
    view = undefined
    configure()
    try {
      radio ??= linked ? new Radio(link?.harborMusic ?? prepareHarborTrack()) : createLabRadio?.()
      if(link)link.harborMusic=undefined
      radio?.start()
    } catch {
      radio = undefined
    }
    if (!gl) {
      const canvas = await sceneCanvas(scope, 'battle', 'high-performance', el('sea') as HTMLCanvasElement)
      if (!canvas) return
      gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    }
    await new Promise((r) => requestAnimationFrame(r))
    if(!scope.active)return
    view = new View(gl, (el('overlay') as HTMLCanvasElement).getContext('2d')!, b)
    setup(b)
    voiceScope?.dispose()
    voiceScope = new SceneScope(linked)
    comms =
      radio && productionCommsProfile().enabled
        ? new LiveComms(el('game'), el('brief'), el('matchEnd'), voiceScope, (active) => {
            if (radio) radio.music.volume = HARBOR_MUSIC_LEVEL * (active ? .5 : 1)
          })
        : undefined
    syncVoice()
    hud(b, usePad, map)
    view.render(0, 1)
    if (!b.player.heavy) view.locks.prewarm(gl)
    // Submit the actual landing assets once behind the opaque loading screen.
    b.phase = 'landing'
    b.round.winner = 1
    b.round.lane = -36
    b.until = 3
    view.render(0, 0, false, pt(-18, -18), 24)
    b.phase = 'idle'
    b.round.winner = b.round.lane = 0
    b.until = 45
    if(linked&&!link?.skipped&&!reduced)view.approach(0,LIVE_REVEAL)
    else view.render(0, linked?0:1)
    el('entry').textContent =
      frame.toUpperCase() + '　 +　' + b.ally.frame.toUpperCase() + '　/　 BLUE FLIGHT'
    entry = 0
    phase('entry')
    if(linked){
      if(!displayLost)revealScene()
      if(link?.skipped||reduced)handoff()
    }else battleAudio.play('deploy', b.player, 0.55)
  } catch (e) {
    if(scope.active)fail(e)
  } finally {
    if(scope.active)el('start').textContent = 'DEPLOY · START BATTLE'
  }
}
function handoff() {
  if (state !== 'entry'||displayLost) return
  if(linked){
    if(!link?.skipped&&!reduced)view?.approach(0,LIVE_END)
    el('game').dataset.sortieElapsed=String(b.time)
    scope.departureLink?.dispose()
    scope.departureLink=undefined
  }
  phase('live')
  radio?.beginBattle()
  if(document.hidden)pause()
  acc = 0
  hud(b, usePad, map)
}
function resume() {
  if(displayLost||leaving)return
  if(confirming){confirming=false;showPause();return}
  if (state === 'pause' || state === 'upgrade') {
    phase('live')
    radio?.pause(false)
    refresh = 0
  }
}
function pause() {
  if (state === 'pause' || state === 'upgrade') {
    resume()
    return
  }
  if (state !== 'live') return
  phase('pause')
  radio?.pause(true)
  showPause()
}
function showPause(){
  dialog(
    linked?'MISSION PAUSED':'MISSION HOLD',
    '<p>Move with WASD or arrows. Space changes form. Land to fire automatically. Hold F or right mouse, then release. G activates Nano Repair. Q opens upgrades. M toggles the map.</p>' +
      (role === 'commander'
        ? '<p>1–5 toggle production. After securing B, pick NORTH (N) or SOUTH (J) in 5 seconds. AI selects on timeout.</p>'
        : '<p>Your AI commander handles production and chooses the landing lane.</p>') +
      '<p>Fly within 3 m of allied troops. Hold LOAD (C), then DROP (E) over a road or outpost.</p><p>Land at B for 8 uncontested seconds. Repair on a linked green cross. Stop enemy infantry at the nearest outpost to protect both links.</p><div class="pair"><button class="gold" id="resume">RESUME</button><button id="mute">' +
      (radio?.mute ? 'UNMUTE' : 'MUTE') +
      '</button><button id="leave">BRIEFING</button></div><input aria-label="Volume" type="range" id="volume" min="0" max="100" value="' +
      (radio?.level ?? 0) * 100 +
      '">',
  )
  button('resume', resume)
  if(linked)el('leave').textContent='WITHDRAW'
  button('leave', ()=>{
    if(!linked){back();return}
    confirming=true
    dialog('WITHDRAW TO HUB?','<p>This battle will end. Your loadout will be kept.</p><div class="pair"><button class="gold" id="missionStay">STAY</button><button id="missionLeave">WITHDRAW</button></div>')
    button('missionStay',resume)
    button('missionLeave',()=>returnHub())
  })
  button('mute', () => {
    if (radio) {
      radio.mute = !radio.mute
      radio.volume()
      syncVoice()
      el('mute').textContent = radio.mute ? 'UNMUTE' : 'MUTE'
    }
  })
  el('volume').oninput = (e) => {
    if (radio) {
      radio.level = +(e.target as HTMLInputElement).value / 100
      radio.volume()
      syncVoice()
    }
  }
}
function upgrade() {
  if (state !== 'live' || !b.player.hero.offers.length) return
  phase('upgrade')
  // As on Frontline, stop simulation and flight noise but keep the score playing.
  battleAudio.flight(0,false,0)
  el('choiceTitle').textContent = 'LEVEL UP · CHOOSE ONE'
  el('heroChoices').dataset.mode = 'offers'
  el('choiceCards').innerHTML = b.player.hero.offers
    .map(
      (c, i) =>
        '<button class="heroCard" id="pick' +
        i +
        '" data-upgrade="' +
        c.id +
        '" data-branch="' +
        c.branch +
        '" title="' +
        c.desc +
        '"><small>' +
        c.branch +
        ' · ' +
        c.kind +
        '</small>' +
        cardArt(c.id) +
        '<strong>' +
        c.name +
        '</strong><span class="abilityDesc">' +
        c.desc +
        '</span></button>',
    )
    .join('')
  b.player.hero.offers.forEach((_, i) =>
    button('pick' + i, () => {
      if (state === 'upgrade') {
        const p = b.player,
          branch = p.hero.offers[i].branch
        p.choose(i)
        view?.fx.pulse(
          new T.Vector3(p.x, 0, p.z),
          branch === 'assault' ? 0xffbd72 : branch === 'logistics' ? 0x8ce8bd : 0x9ccaff,
          5,
        )
        resume()
      }
    }),
  )
  button('closeChoices', resume)
  if (usePad) padFocus(el('choiceCards'), 0)
}
function end() {
  if (b.match.outcome === 'playing') return
  comms?.stop()
  phase('end')
  radio?.pause(true)
  const r = b.report(),
    root = el('matchEnd'),
    p = b.player
  root.dataset.outcome = b.match.outcome
  el('matchResult').textContent = b.match.outcome.toUpperCase()
  el('matchDecks').innerHTML = b.fleets
    .map(
      (t) =>
        '<div data-side="' +
        (t.s === 1 ? 'blue' : 'orange') +
        '"><small></small><span class="resultUnitStrip">' +
        t.cards
          .map(
            (c) =>
              '<span class="resultUnit" title="' +
              c.name +
              '"><span class="hudIcon icon-' +
              c.id +
              '"></span><b>' +
              c.icon +
              '</b></span>',
          )
          .join('') +
        '</span></div>',
    )
    .join('')
  ;(el('resultDetails') as HTMLDetailsElement).open = false
  el('battleReport').innerHTML =
    '<h4>FLIGHT LOG　 /　' +
    r.build +
    '　 •　' +
    r.seed +
    '</h4>' +
    r.pilots
      .map(
        (h, i) =>
          '<div class="bwRow"><span style="color:' +
          (i < 2 ? '#57cfff' : '#ff9261') +
          '">' +
          (b.aces[i] === b.player ? 'YOU' : h.team.toUpperCase()) +
          ' • ' +
          h.role.toUpperCase() +
          '</span><span>' +
          h.frame.toUpperCase() +
          '　LV ' +
          h.level +
          '</span><span>' +
          h.kills +
          ' K　' +
          h.deaths +
          ' D　' +
          Math.floor(h.damage) +
          ' DMG</span></div>',
      )
      .join('') +
    '<p>' +
    r.stations.map((q) => q.id + ' ' + q.captures.join(' / ')).join('　 •　 ') +
    '　 captures</p><h4>LEVIATHAN</h4><p>' +
    (r.rounds
      .filter((q) => q.landed)
      .map(
        (q) =>
          (q.winner === 1 ? 'Blue ' : 'Orange ') +
          laneName(q.lane) +
          ' • ' +
          Math.round(q.hqDamage) +
          ' HQ' +
          (q.killed ? ' • destroyed' : ''),
      )
      .join('　') || 'No landings') +
    '</p><p>BUILD　' +
    (p.hero.chosen.map((c) => c.name).join(' • ') || 'Standard') +
    '</p>'
  debrief = new Debrief(root, () => (radio && !radio.mute ? radio.level : 0), undefined, p.heavy)
  debrief.show(
    b.match.outcome,
    b.time >= 420,
    {
      time: clock(r.elapsed),
      blue: r.hq.blue,
      orange: r.hq.orange,
      posts: [b.count(1), b.count(-1)],
      kills: p.kills,
      level: p.hero.level,
      deaths: p.deaths,
    },
    false,
    true,
  )
  if(linked){
    el('changeDeck').textContent='LOADOUT'
    el('returnPractice').textContent='HANGAR'
  }
  button('replay', () => {
    if(!linked||!mission){void start();return}
    if(leaving)return
    leaving=true
    transitionTo(harborHref({...mission,frame,seed:newSeed(seed)},true))
  })
  button('changeDeck', () => linked?returnHub(true):back())
  button('returnPractice', () => linked?returnHub():location.assign('./workspace.html'))
  el('copyReportStatus').textContent = ''
  show('copyReportFallback', false)
  const text = JSON.stringify(r)
  button('exportBattleReport', () => {
    const a = document.createElement('a')
    a.download = 'Breakwater-' + r.seed + '.json'
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  })
  button('copyBattleReport', async () => {
    try {
      await navigator.clipboard.writeText(text)
      el('copyReportStatus').textContent = 'COPIED'
    } catch {
      show('copyReportFallback', true)
      const x = el('copyReportText') as HTMLTextAreaElement
      x.value = text
      x.select()
      if (document.execCommand('copy')) {
        show('copyReportFallback', false)
        el('copyReportStatus').textContent = 'COPIED'
      }
    }
  })
  button('closeReportFallback', () => show('copyReportFallback', false))
  if (usePad) el('replay').focus()
}

button('deckCancel', () => (location.href = './workspace.html'))
button('armyDetails', () => {
  const open = el('armyHud').classList.toggle('detailsOpen')
  el('armyDetails').setAttribute('aria-expanded', String(open))
})
button('start', () => void start())
button('skip', handoff)
button('pause', pause)
button('up', upgrade)
button('map', () => (map = !map))
// Secondary touches do not synthesize clicks. Consume each action on press,
// keeping native keyboard and assistive activation without a second toggle.
for (const key of ['transform', 'drop', 'active'] as const) {
  const node = el(key)
  node.onpointerdown = (e) => {
    if (state !== 'live' || e.button !== 0) return
    e.preventDefault()
    input[key] = true
  }
  node.onclick = (e) => {
    if (!e.detail && state === 'live') input[key] = true
  }
}
function select(z: number) {
  if (!el('choice').hidden && state === 'live' && role === 'commander') {
    b.select(z)
    refresh = 0
  }
}
for (const node of el('choice').querySelectorAll('button'))
  node.onclick = () => select(Number(node.dataset.lane))
function toggle(i: number) {
  if (state === 'live' && role === 'commander') {
    const t = b.fleets[0]
    t.auto[i] = !t.auto[i]
    if(linked&&!t.auto[i]&&canCapture(t.cards[i].id)&&!t.cards.some((c,j)=>t.auto[j]&&canCapture(c.id)))
      b.say('Capture production paused',2)
    refresh = 0
  }
}
el('cards').onclick = (e) => {
  const c = (e.target as Element).closest('button')
  if (c) toggle(Array.from(el('cards').children).indexOf(c))
}
const listen = scope.events(window)
listen.addEventListener('keydown', (e) => {
  usePad = false
  if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
  const k = e.key.toLowerCase()
  if (state === 'entry' && ['escape', ' ', 'enter'].includes(k)) {
    e.preventDefault()
    handoff()
    return
  }
  if (k === 'escape' || (state === 'upgrade' && k === 'q')) {
    pause()
    return
  }
  if (state !== 'live') return
  if (k === ' ' || k.startsWith('arrow')) e.preventDefault()
  keys.add(k)
  if (k === ' ') input.transform = true
  if (k === 'm') map = !map
  if (k === 'q') upgrade()
  if (k === 'f') beginFire('keyboard')
  if (k === 'g') input.active = true
  if (k === 'n') select(-36)
  if (k === 'j') select(36)
  if (k === 'e') input.drop = true
  if (k === 'c') pendingLoad = input.load = true
  if (/^[1-5]$/.test(k)) toggle(+k - 1)
})
listen.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase()
  keys.delete(k)
  if (k === 'f' && state === 'live') endFire('keyboard')
  if (k === 'c') input.load = false
})
listen.addEventListener('contextmenu', (e) => e.preventDefault())
listen.addEventListener('pointerdown', (e) => {
  usePad = false
  if (state !== 'live') return
  const target = e.target as HTMLElement
  if (stick === -1 && target.closest('#stick')) stick = e.pointerId
  if (
    loadingPointer === -1 &&
    (target.closest('#load') || (e.pointerType === 'mouse' && e.button === 0 && target.id === 'sea'))
  ) {
    loadingPointer = e.pointerId
    pendingLoad = input.load = true
  }
  if (aim === -1 && (target.closest('#missile') || e.button === 2) && beginFire('pointer')) {
    aim = e.pointerId
    anchor = pt(e.clientX, e.clientY)
  }
  if (stick === e.pointerId || aim === e.pointerId || loadingPointer === e.pointerId) {
    target.setPointerCapture(e.pointerId)
    point(e)
  }
})
function point(e: PointerEvent) {
  if (stick === e.pointerId) {
    const base = el('stick'),
      r = base.getBoundingClientRect()
    joy = stickVector(
      e.clientX - r.left - r.width / 2,
      e.clientY - r.top - r.height / 2,
      base.clientWidth * screenSize.scale,
      base.clientHeight * screenSize.scale,
      screenSize.rotated,
    )
    el('knob').style.transform = 'translate(' + joy.x * 53 + '%,' + joy.z * 53 + '%)'
  }
  if (aim === e.pointerId) {
    const mouse = e.buttons === 2,
      x =
        e.clientX -
        (mouse
          ? screenSize.left +
            ((screenSize.rotated ? screenSize.height : screenSize.width) * screenSize.scale) / 2
          : anchor.x),
      z =
        e.clientY -
        (mouse
          ? screenSize.top +
            ((screenSize.rotated ? screenSize.width : screenSize.height) * screenSize.scale) / 2
          : anchor.z)
    const d = logicalDelta(x / screenSize.scale, z / screenSize.scale, screenSize.rotated)
    const gap = Math.hypot(d.x, d.y)
    if (mouse && b.player.heavy && view) {
      cursor ??= new T.Vector2()
      cursor.set((2 * d.x) / view.w, (-2 * d.y) / view.h)
      aimAtCursor()
    } else input.aim = salvoDragHeading(d.x, d.y, input.aim)
    const guide = el('missile').querySelector<HTMLElement>('.salvoAimGuide')
    if (guide && b.player.heavy) {
      guide.hidden = false
      guide.style.setProperty('--aim-x', d.x * Math.min(1, 22 / Math.max(gap, 1)) + 'px')
      guide.style.setProperty('--aim-y', d.y * Math.min(1, 22 / Math.max(gap, 1)) + 'px')
    }
  }
}
listen.addEventListener('pointermove', point)
for (const event of ['pointerup', 'pointercancel'] as const)
  listen.addEventListener(event, (e) => {
    if (e.pointerId === stick) {
      stick = -1
      joy = pt(0, 0)
      el('knob').style.transform = 'translate(0px,0px)'
    }
    if (e.pointerId === aim) endFire('pointer', event === 'pointerup')
    if (e.pointerId === loadingPointer) {
      if (event === 'pointercancel') pendingLoad = false
      loadingPointer = -1
      input.load = false
    }
  })
listen.addEventListener('blur', () => {
  clear()
  if (state === 'live') pause()
})
scope.own(()=>{
  cancelAnimationFrame(raf)
  const renderer=gl
  dispose()
  renderer?.forceContextLoss()
  delete document.body.dataset.state
})
scope.onDeparture(()=>{comms?.stop();debrief?.stop();radio?.pause(true)})
scope.events(document).addEventListener('visibilitychange',()=>{
  clear()
  acc=0
  last=performance.now()
  if(document.hidden){
    if(state==='live')pause()
    else if(state==='entry'||state==='upgrade')radio?.pause(true)
    debrief?.stop()
  }else{
    if((state==='entry'||state==='upgrade')&&!displayLost)radio?.pause(false)
    resize()
  }
})
const sea=el('sea') as HTMLCanvasElement
const recovery=document.createElement('div')
recovery.id='harbor-recovery'
recovery.hidden=true
recovery.setAttribute('role','alert')
recovery.innerHTML='<div>RESTORING 3D DISPLAY…</div><button>RETURN TO '+(linked?'HUB':'BRIEFING')+'</button>'
el('app').append(recovery)
recovery.querySelector('button')!.onclick=()=>linked?returnHub():location.reload()
scope.events(sea).addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  displayLost=true
  clear()
  if(state==='live')pause()
  radio?.pause(true)
  comms?.stop()
  recovery.hidden=false
  revealScene()
})
scope.events(sea).addEventListener('webglcontextrestored',()=>{
  scope.frame(()=>{
    view?.restore()
    displayLost=false
    clear()
    acc=0
    last=performance.now()
    recovery.hidden=true
    if((state==='entry'||state==='upgrade')&&!document.hidden)radio?.pause(false)
    if(view&&state!=='entry')view.render(0,0,map)
  })
})
function controller() {
  const j = pad.read(connectedPad())
  if (j.active) usePad = true
  if (j.changed && usePad) clear()
  const press = j.pressed
  const step = j.navStep || Number(press(K.right) || press(K.down)) - Number(press(K.left) || press(K.up))
  if (state !== 'live') {
    if (state === 'entry') {
      if (press(0) || press(9)) handoff()
      return
    }
    if (state === 'loading') return
    const root =
      state === 'prep'
        ? el('prep')
        : state === 'upgrade'
          ? el('heroChoices')
          : state === 'end'
            ? el('matchEnd')
            : el('modal')
    if (step) padFocus(root, step)
    if (press(0)) padConfirm(root)
    if (press(9) && state === 'prep') void start()
    if (press(1) || press(9) || (state === 'upgrade' && press(2))) resume()
    return
  }
  if (press(9)) {
    pause()
    return
  }
  if (press(2)) {
    upgrade()
    return
  }
  if (press(3) && role === 'commander') {
    if (trigger) endFire(trigger, false)
    production = !production
    el('game').classList.toggle('pad-army', production)
    input = controls()
    if (!production) padClearSelection(el('cards'))
  }
  if (!el('choice').hidden) {
    if (press(12)) select(-36)
    if (press(13)) select(36)
  }
  if (production) {
    if (step) card = (card + step + 5) % 5
    padClearSelection(el('cards'))
    ;(el('cards').children[card] as HTMLElement).dataset.padSelected = 'true'
    if (press(0)) toggle(card)
    if (press(1)) {
      production = false
      el('game').classList.remove('pad-army')
      padClearSelection(el('cards'))
    }
    return
  }
  if (press(4)) input.transform = true
  if (press(5)) input.active = true
  if (press(7)) beginFire('pad')
  if (j.released(7)) endFire('pad')
  if (press(0)) input.drop = true
  if (press(1)) pendingLoad = input.load = true
  if (j.released(1)) input.load = false
  const held = (k: string) => Number(keys.has(k))
  input.x = j.x + joy.x + held('d') + held('arrowright') - held('a') - held('arrowleft')
  input.z = j.z + joy.z + held('s') + held('arrowdown') - held('w') - held('arrowup')
  if (cursor) aimAtCursor()
  if (input.fire && aim === -1 && Math.hypot(input.x, input.z) > 0.25)
    input.aim = Math.atan2(input.x, input.z)
}
function loop(now: number) {
  const dt = clamp((now - last) / 1000, 0, 1)
  last = now
  if(displayLost||leaving||document.hidden){raf=scope.frame(loop);return}
  controller()
  if (state === 'end') debrief?.tick()
  if (state === 'entry' && view) {
    if(linked){
      entry+=Math.min(.25,dt)
      const t=link?.skipped||reduced?LIVE_END:Math.min(LIVE_END,LIVE_REVEAL+entry)
      if(t===LIVE_END)handoff()
      else view.approach(Math.min(.08,dt),t)
    }else{
      entry += dt
      view.render(dt, clamp(1 - entry / 3.5))
      if (entry >= 3.5) handoff()
    }
  } else if (state === 'live' && view) {
    // Match the production frame budget after a browser stall.
    const elapsed = Math.min(0.08, dt)
    acc += elapsed
    while (acc + 1e-10 >= PILOT_TICK && b.match.outcome === 'playing') {
      view.beforeStep()
      if (pendingLoad && !input.load) b.tick({ ...input, load: true })
      else b.tick(input)
      if (trigger && b.player.heavy && !b.player.salvoReady) endFire(trigger, false)
      pendingLoad = false
      acc = Math.max(0, acc - PILOT_TICK)
      input.transform = input.drop = input.release = input.active = false
      if (!input.fire) input.aim = NaN
      for (const e of b.effects) {
        const d = dist(e.a, b.player)
        if (['horn', 'rail', 'charge', 'ramp'].includes(e.kind)) radio?.play(e.kind)
        if (d < 72 || map) view.enqueue(e)
      }
      if (b.lev && b.lev.brace === 0 && b.ticks % 12 === 0)
        radio?.play('step', clamp(1 - dist(b.lev, b.player) / 40))
    }
    const team = b.team(1),
      p = b.player
    comms?.battleAt(
      b.time,
      {
        stand: team.stand.holding ? 'rally' : team.stand.launch > 0 ? 'charge' : undefined,
        captures: b.secured,
        losses: b.lost,
        hq: team.hq.hp,
        hero: p.hp,
        heroMax: p.max,
        rivalKills: p.frags,
      },
      map,
      linked,
    )
    view.render(elapsed, 0, map, undefined, undefined, acc)
    health(view, elapsed)
    fps += (1 / Math.max(0.005, dt) - fps) * 0.08
    el('fps').textContent = String(Math.round(fps))
    if ((refresh -= dt) <= 0) {
      hud(b, usePad, map)
      view.syncMasks()
      refresh = 0.08
    }
    if (b.match.outcome !== 'playing') end()
  }
  raf = scope.frame(loop)
}
// Scroll along the player's vertical axis even with orientation lock enabled.
for (const pane of document.querySelectorAll<HTMLElement>('#bwBody,.resultBody,#modal,#heroChoices')) {
  let drag: number | undefined,
    origin = 0,
    scroll = 0,
    scroller = pane
  pane.addEventListener(
    'touchstart',
    (e) => {
      if (!screenSize.rotated || e.touches.length !== 1) return
      drag = e.touches[0].identifier
      origin = e.touches[0].clientX
      scroller = pane.querySelector<HTMLElement>('.dialog') ?? pane
      scroll = scroller.scrollTop
    },
    { passive: true },
  )
  pane.addEventListener(
    'touchmove',
    (e) => {
      const t = Array.from(e.changedTouches).find((t) => t.identifier === drag)
      if (
        !screenSize.rotated ||
        !t ||
        Math.abs(t.clientX - origin) < 4 ||
        scroller.scrollHeight <= scroller.clientHeight
      )
        return
      if (e.cancelable) e.preventDefault()
      scroller.scrollTop = scroll + (t.clientX - origin) / screenSize.scale
    },
    { passive: false },
  )
  for (const type of ['touchend', 'touchcancel'] as const)
    pane.addEventListener(type, () => {
      drag = undefined
    })
}
function resize() {
  const previous = screenSize.rotated
  layout()
  if (previous !== screenSize.rotated) {
    clear()
    acc = 0
  }
  if (view) {
    view.resize()
    refresh = 0
  }
}
resize()
listen.addEventListener('resize', resize)
listen.addEventListener('orientationchange', resize)
listen.addEventListener('pageshow', resize)
const viewportEvents = scope.events(window.visualViewport)
viewportEvents?.addEventListener('resize', resize)
viewportEvents?.addEventListener('scroll', resize)
// WebKit can take a second thumb on the battlefield as a page zoom.
for (const event of ['gesturestart', 'gesturechange']) {
  scope.events(el('game')).addEventListener(
    event,
    (e) => {
      if (state === 'live' && e.cancelable && el('game').classList.contains('touch-layout'))
        e.preventDefault()
    },
    { passive: false },
  )
}
if(linked){
  el('game').dataset.battlefield='breakwater'
  el('game').dataset.seed=String(seed)
  await start()
}else{
  configure()
  phase('prep')
}
raf = scope.frame(loop)
}
