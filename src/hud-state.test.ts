import {describe,it,expect} from 'vitest';import {cooldownHUD,shiftHUD,cargoHUD} from './hud-state';
describe('presentation-only action states',()=>{
 it('shows real remaining time and clamps progress for missile interval upgrades',()=>{expect(cooldownHUD(2,4)).toEqual({state:'cooling',progress:.5,text:'2.0s'});expect(cooldownHUD(6,4).progress).toBe(1);expect(cooldownHUD(0,6).state).toBe('ready');expect(cooldownHUD(0,6,true).state).toBe('blocked');expect(cooldownHUD(0,6,false,true).state).toBe('active');});
 it('represents transformation without inventing a cooldown',()=>{expect(shiftHUD(true,.5,true,true)).toEqual({state:'active',progress:.5,text:'SHIFTING'});expect(shiftHUD(false,0,true,false).text).toBe('NO LAND');expect(shiftHUD(false,0,true,true).state).toBe('ready');expect(shiftHUD(true,1,false,true).state).toBe('blocked');});
 it('shows capacity, loading and drop constraints',()=>{expect(cargoHUD(0,3,false,false,true).drop.text).toBe('EMPTY');expect(cargoHUD(3,3,false,true,false).load.text).toBe('FULL 3/3');expect(cargoHUD(1,3,true,false,false).load.state).toBe('active');expect(cargoHUD(1,3,false,false,true).drop.text).toBe('NO DROP · 1/3');});
});
import {battleAlertState} from './battle-alert';
describe('battle emergency notification',()=>{
 const cards=[{id:'tank',name:'Tank',icon:'TNK'},{id:'repair',name:'Repair',icon:'REP'}];
 const warning={text:'HQ UNDER ATTACK',kind:'danger',hq:true};
 it('rally supersedes ordinary warnings and only shows actual held units',()=>{
  const view=battleAlertState(warning,{holding:true,launch:0},cards);
  expect(view).toMatchObject({phase:'rally',kind:'stand',title:'LAST STAND',count:2,cards,hq:true,hidden:false});
  expect(battleAlertState(null,{holding:true,launch:0},cards.slice(0,1)).key).not.toBe(view.key);
 });
 it('displays the release phase without pretending to rally more troops',()=>{
  expect(battleAlertState(null,{holding:false,launch:1},cards)).toMatchObject({phase:'charge',title:'COUNTERATTACK!',count:0,cards:[],hq:true});
 });
 it('reverts to existing alerts and clears the HQ warning when resolved',()=>{
  expect(battleAlertState(warning,{holding:false,launch:0},[])).toMatchObject({phase:'',title:warning.text,kind:'danger',hq:true});
  expect(battleAlertState({text:'OUTPOST A CAPTURED',kind:'good',hq:false},{holding:false,launch:0},[])).toMatchObject({hq:false,hidden:false,kind:'good'});
  expect(battleAlertState(null,{holding:false,launch:0},[])).toMatchObject({hidden:true,hq:false});
 });
});
