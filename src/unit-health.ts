import * as T from 'three';
import {unitBarHeight,type UnitKind} from './unit-art';
const geo=new T.PlaneGeometry(1,1);geo.userData.sharedArmy=true;
const mat=(color:number)=>new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,side:T.DoubleSide});
const bg=mat(0x19282e),blue=mat(0x70d9ed),orange=mat(0xffa46a),shieldMat=mat(0xc1e9ff),squadMat=mat(0xffdb74);
const states=new WeakMap<T.Mesh,{group:T.Group;shield:T.Mesh;marker?:T.Mesh;kind:UnitKind}>();
export function createUnitHealth(root:T.Group,kind:UnitKind,enemy=false){
 const g=new T.Group();g.name='unit-health';g.position.y=unitBarHeight(kind)+.16;g.visible=false;root.add(g);
 const back=new T.Mesh(geo,bg);back.scale.set(1,1,1);back.renderOrder=30;g.add(back);
 const fill=new T.Mesh(geo,enemy?orange:blue);fill.name='health-fill';fill.renderOrder=31;g.add(fill);
 const shield=new T.Mesh(geo,shieldMat);shield.renderOrder=32;shield.visible=false;g.add(shield);states.set(fill,{group:g,shield,kind});return fill;
}
const q=new T.Quaternion(),cameraQ=new T.Quaternion();
export function updateUnitHealth(bar:T.Mesh,root:T.Group,camera:T.Camera,worldPerPixel:number,hp:number,maxHp:number,shieldValue:number,all=false,fall=0,enhanced=false){
 const s=states.get(bar);if(!s)return;
 const fraction=T.MathUtils.clamp(hp/Math.max(1,maxHp),0,1);
 s.group.visible=hp>0&&fall<=0&&(enhanced||all||s.kind==='helicopter'||fraction<.999||shieldValue>0);
 if(!s.group.visible)return;
 if(enhanced&&!s.marker){
  const pin=new T.Mesh(geo,squadMat);pin.renderOrder=33;pin.position.set(-.56,0,.02);
  pin.scale.set(.069,.86,1);pin.rotation.z=-.36;s.group.add(pin);s.marker=pin;
 }
 if(s.marker)s.marker.visible=enhanced;
 // Face the camera independently of hull yaw, and maintain a consistent pixel size.
 root.getWorldQuaternion(q).invert();camera.getWorldQuaternion(cameraQ);s.group.quaternion.copy(q.multiply(cameraQ));
 const width=((s.kind==='infantry'||s.kind==='rocket')?23:s.kind==='helicopter'?24:29)*worldPerPixel;
 s.group.scale.set(width,5*worldPerPixel,1);
 bar.scale.set(.92*fraction,.60,1);bar.position.set(-.46+.46*fraction,0,.012);
 const sh=T.MathUtils.clamp(shieldValue/25,0,1);s.shield.visible=sh>0;s.shield.scale.set(.92*sh,.18,1);s.shield.position.set(-.46+.46*sh,.36,.014);
}
