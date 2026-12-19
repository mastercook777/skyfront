import {describe,expect,it} from 'vitest'
import {unitCatalog} from './army'
import {ids} from './decks'
import {Battle} from './breakwater/battle'
import {harborDeck,harborHref,harborPresets,parseHarbor,newSeed} from './operation'

describe('Operation / Breakwater',()=>{
 it('accepts exactly 50 of 56 five-unit combinations including rocket-only capture',()=>{
   let count=0
   for(let n=0;n<256;n++){
     const lineup=unitCatalog.filter((_,i)=>n&(1<<i))
     if(lineup.length!==5)continue
     const valid=ids(lineup).some(id=>id==='infantry'||id==='rocket')
     expect(!!harborDeck(ids(lineup))).toBe(valid)
     if(valid)count++
   }
   expect(count).toBe(50)
 })
 it('validates the ordered launch snapshot without browser storage',()=>{
   const cards=harborDeck(['heavyTank','tank','helicopter','rocket','repair'])!
   for(const role of ['commander','pilot'] as const)for(const frame of ['vanguard','bastion'] as const){
     const mission={role,frame,cards,seed:7351}
     const q=new URL(harborHref(mission,true),'https://example.org').searchParams
     expect(parseHarbor(q)).toEqual(mission)
     const b=new Battle(role,frame,7351,0,'normal',cards)
     expect(b.player.frame).toBe(frame)
     expect(b.ally.frame).not.toBe(frame)
     expect(b.report().teams[0].deck).toEqual(ids(cards))
     expect(b.report().teams[1].deck).toEqual(harborPresets[7351%3])
     for(const [key,bad] of [['role','other'],['seed','-1'],['frame','other'],['army','tank,tank,rocket,aa,repair'],['army','tank,heavyTank,artillery,aa,repair']]){
       const broken=new URLSearchParams(q)
       broken.set(key,bad)
       expect(parseHarbor(broken)).toBeNull()
     }
   }
 })
 it('uses a fresh seed on replay',()=>{expect(newSeed(0)).not.toBe(0)})
})

it('returns both wings to their unchanged spawn points without advancing the simulation',async()=>{
 const {wingEntryPose,entryFlightPose,LIVE_REVEAL,LIVE_END}=await import('./live-entry-pose')
 for(const role of ['commander','pilot'] as const){
  const battle=new Battle(role,'vanguard',7351)
  const {player,ally}=battle
  const path=(t:number)=>wingEntryPose(t,player,ally,ally.floorY)
  for(let i=0;i<=90;i++){
    const t=LIVE_REVEAL+(LIVE_END-LIVE_REVEAL)*i/90
    const a=entryFlightPose(t,player,player.floorY),b=path(t)
    expect(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)).toBeGreaterThan(7.5)
  }
  expect(path(LIVE_END)).toEqual(entryFlightPose(LIVE_END,ally,ally.floorY))
  expect(battle.ticks).toBe(0)
 }
})
