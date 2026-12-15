import {describe,it,expect} from 'vitest';
import {PadInput,padKeys,padStick} from './gamepad';
const make=(pressed:number[]=[],axes=[0,0],index=0)=>({index,mapping:'standard' as const,connected:true,axes,buttons:Array.from({length:17},(_,i)=>({pressed:pressed.includes(i),value:pressed.includes(i)?1:0,touched:false}))});
describe('Nintendo physical layout',()=>{
 it('accepts an Android controller with an empty mapping',()=>{const p=new PadInput(),raw=()=>({...make(),mapping:'' as const});expect(p.read(raw()).connected).toBe(true);expect(p.read({...raw(),axes:[1,0]}).x).toBe(1);});
 it('does not block arming on unused raw buttons',()=>{const p=new PadInput();expect(p.read({...make([16]),mapping:'' as const}).ready).toBe(true);});
 it('keeps disconnect protection for raw controllers',()=>{const p=new PadInput();p.read({...make(),mapping:'' as const});expect(p.read({...make([7]),mapping:'' as const}).pressed(7)).toBe(true);expect(p.read(null).released(7)).toBe(false);});
 it('maps positions, right trigger and leaves RB unbound',()=>{expect(padKeys).toMatchObject({load:0,confirm:1,production:2,upgrade:3,transform:4,missile:7,pause:9});expect(Object.values(padKeys)).not.toContain(5);});
 it('uses radial deadzone and clamps diagonal magnitude',()=>{expect(padStick(.08,.09)).toEqual({x:0,z:0});expect(Math.hypot(...Object.values(padStick(1,1)))).toBeCloseTo(1);});
 it('emits hold and release once and never release on disconnect',()=>{const p=new PadInput();p.read(make());expect(p.read(make([7])).pressed(7)).toBe(true);expect(p.read(make([7])).pressed(7)).toBe(false);expect(p.read(make()).released(7)).toBe(true);p.read(make([7]));expect(p.read(null).released(7)).toBe(false);});
 it('requires neutral after reconnect or reset',()=>{const p=new PadInput();p.read(make());p.read(make([7]));p.reset();expect(p.read(make([7])).ready).toBe(false);expect(p.read(make()).released(7)).toBe(false);expect(p.read(make([7])).pressed(7)).toBe(true);expect(p.read(make([7],[1,0],1)).x).toBe(0);});
 it('drops movement and edges when unfocused',()=>{const p=new PadInput();p.read(make());expect(p.read(make([],[1,0])).x).toBe(1);expect(p.read(make([7],[1,0]),false).x).toBe(0);expect(p.read(make([7])).ready).toBe(false);});
});
