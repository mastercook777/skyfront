import {describe,it,expect} from 'vitest';
import {fronts,frontGoal,captureAdvance,openSpawn,frontStatus} from './frontline';
import type {Role} from './formation';
const unit=(id:Role,x:number,z=0,lane=0)=>({card:{id,speed:4,range:id==='artillery'?18:7,hp:100},root:{position:{x,z}},hp:100,fall:0,lane});
const posts=(owner:'blue'|'orange'|'neutral')=>[-28,0,28].map(z=>({z,owner}));
const mid=<T extends ReturnType<typeof unit>>(own:T[],enemy:T[],owner:'blue'|'orange'|'neutral',side:1|-1=1)=>fronts(own,enemy,posts(owner),side)[1];
describe('frontline doctrine',()=>{
 it('keeps one local infantry guard only with a viable attack group',()=>{const a=unit('infantry',-3),b=unit('infantry',-6),c=unit('tank',4);const f=mid([a,b,c],[],'blue');expect(f.guard).toBe(a);expect(frontGoal(a,f,1).guard).toBe(true);expect(frontGoal(b,f,1).x).toBe(24);expect(mid([a,b],[],'blue').guard).toBeUndefined();});
 it('stages both teams on their own lane before converging on HQ',()=>{const a=unit('tank',4,28,28),b=unit('tank',-4,28,28);const f=fronts([a],[],posts('blue'),1)[2],g=fronts([b],[],posts('orange'),-1)[2];expect(frontGoal(a,f,1)).toMatchObject({x:24,z:28,assault:false});expect(frontGoal(b,g,-1)).toMatchObject({x:-24,z:28,assault:false});a.root.position.x=24;expect(frontGoal(a,f,1)).toMatchObject({x:48,z:4,assault:true});});
 it('support follows the core and can progress beyond the staged bank',()=>{const a=unit('tank',-9),b=unit('artillery',-14);const f=mid([a,b],[],'neutral');expect(frontGoal(b,f,1).x).toBeLessThan(-3.8);b.root.position.x=18;expect(frontGoal(b,mid([b],[],'blue'),1).assault).toBe(true);});
 it('recognizes local pressure and permits capture movement only outside the ring and distant from target',()=>{const a=unit('infantry',-8),b=unit('tank',-2);const f=mid([a],[b],'neutral');expect(f.pressure).toBe(1);expect(captureAdvance(a,f,6)).toBe(true);expect(captureAdvance(a,f,2)).toBe(false);a.root.position.x=-4;expect(captureAdvance(a,f,6)).toBe(false);expect(mid([a],[b],'blue').mode).toBe('hold');});
 it('finds spaced legal dispatch point or waits instead of overlapping',()=>{const a=unit('tank',0);expect(openSpawn({x:0,z:0},[a],()=>true)).toEqual({x:0,z:1.8});expect(openSpawn({x:0,z:0},[a],()=>false)).toBeNull();});
 it('contact map uses actual proximity, ignores falling and dead units',()=>{const a=unit('tank',-5),b=unit('tank',0);expect(frontStatus([a],[b],posts('neutral'))[1].contact).toBe(-2.5);b.root.position.x=30;expect(frontStatus([a],[b],posts('neutral'))[1].contact).toBeNull();b.root.position.x=0;b.fall=3;expect(frontStatus([a],[b],posts('neutral'))[1].contact).toBeNull();});
});

it('retains a committed assault through route backtracking or lost ownership and does not treat helicopters as ground contact',()=>{for(const side of [1,-1] as const){const a={...unit('infantry',side*19,18,28),assault:true};const h=unit('helicopter',side*4,28,28);const f=fronts([a],[h],posts('neutral'),side)[2];expect(f.pressure).toBe(0);expect(frontGoal(a,f,side)).toMatchObject({x:side*48,z:4,assault:true});a.root.position.x=side*14;expect(frontGoal(a,f,side).assault).toBe(false);}});
it('reserves larger dispatch clearance for heavy armor without changing capture range',()=>{const a=unit('heavyTank',0);const p=openSpawn({x:0,z:0},[a],()=>true,'heavyTank')!;expect(Math.hypot(p.x,p.z)).toBeGreaterThanOrEqual(3.06);});
