import type {Card} from './army'
import {canCapture} from './capture'
import {ids,parseDeck} from './decks'
import type {HeroFrame} from './hero'

export type Role = 'commander' | 'pilot'
export type HarborMission = { role:Role; cards:readonly Card[]; frame:HeroFrame; seed:number }
export const harborPresets = [
  ['infantry', 'tank', 'rocket', 'aa', 'repair'],
  ['infantry', 'heavyTank', 'artillery', 'rocket', 'repair'],
  ['infantry', 'tank', 'helicopter', 'aa', 'artillery'],
]
export const harborNames = ['Balanced','Siege','Air cover']
export const hasCapture = (cards:readonly Card[]) => cards.some(c=>canCapture(c.id))
export function harborDeck(raw:unknown){
  const cards=parseDeck(raw)
  return cards && hasCapture(cards) ? cards : null
}

const storageKey='skyfront.breakwater.armyDeck'
export function readHarborDeck(){
  try {
    const cards=harborDeck(JSON.parse(localStorage.getItem(storageKey)??'null'))
    if(cards)return cards
  }catch{/* A private session can still sortie. */}
  return harborDeck(harborPresets[0])!
}
export function saveHarborDeck(cards:readonly Card[]){
  if(!harborDeck(ids(cards)))return false
  try{localStorage.setItem(storageKey,JSON.stringify(ids(cards)));return true}catch{return false}
}
export function newSeed(previous?:number){
  const seed=crypto.getRandomValues(new Uint32Array(1))[0]%999999
  return seed===previous?(seed+1)%999999:seed
}
export function harborHref(m:HarborMission,rematch=false){
  const q=new URLSearchParams({deploy:'hub',map:'breakwater',role:m.role,frame:m.frame,army:ids(m.cards).join(','),seed:String(m.seed)})
  if(rematch)q.set('rematch','1')
  return (rematch?'./hangar.html?':'./breakwater.html?')+q
}
export function parseHarbor(q:URLSearchParams):HarborMission|null{
  const role=q.get('role'),frame=q.get('frame'),cards=harborDeck(q.get('army')?.split(',')),seed=q.get('seed')
  if(q.get('deploy')!=='hub'||q.get('map')!=='breakwater'||!cards||!seed||!/^\d{1,6}$/.test(seed))return null
  if((role!=='commander'&&role!=='pilot')||(frame!=='bastion'&&frame!=='vanguard'))return null
  return {role,frame,cards,seed:Number(seed)}
}
