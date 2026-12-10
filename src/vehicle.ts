import * as T from 'three';
import {militaryMaterial} from './render-style';
const mat=(color:number,metalness=.25,roughness=.48)=>militaryMaterial(color,metalness,roughness);
const ivory=mat(0xdde5e8),dark=mat(0x253440,.45),gun=mat(0x53616a,.65),glass=mat(0x173b55,.55,.18),blue=mat(0x205dab),red=mat(0xc9323d),rivalTrim=mat(0x81503b),orange=mat(0xc86b3f),trim=mat(0xe5ad52),glow=new T.MeshBasicMaterial({color:0x91e8ff}),hot=new T.MeshBasicMaterial({color:0xffd294}),exhaust=new T.MeshBasicMaterial({color:0x65cfff,transparent:true,opacity:.65,depthWrite:false}),exhaustRed=new T.MeshBasicMaterial({color:0xffab63,transparent:true,opacity:.65,depthWrite:false});
const plumeGeo=new T.ConeGeometry(.25,1.45,8);
function part(g:T.Group,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function box(g:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){return part(g,new T.BoxGeometry(w,h,d),m,x,y,z);}
function plate(g:T.Group,points:number[][],depth:number,m:T.Material,y:number){const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));s.closePath();const o=part(g,new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:1,steps:1}),m,0,y,0);o.rotation.x=Math.PI/2;return o;}
type FlightRig={wings:T.Group[];fins:T.Group[];plumes:T.Mesh[];nose:T.Group;pods:T.Group[]};
export function createAircraft(enemy=false){
 const g=new T.Group(),team=enemy?orange:blue,signal=enemy?rivalTrim:red,light=enemy?hot:glow,wings:T.Group[]=[],fins:T.Group[]=[],plumes:T.Mesh[]=[],pods:T.Group[]=[];
 const nose=new T.Group();nose.position.z=1.05;g.add(nose);
 plate(nose,[[-.71,-.65],[.71,-.65],[.49,1.12],[0,2.13],[-.49,1.12]],.43,ivory,.28);
 plate(nose,[[-.34,.52],[.34,.52],[.23,1.38],[0,2.13],[-.23,1.38]],.08,team,.34);box(nose,.12,.045,.42,trim,0,.39,1.29);
 plate(nose,[[-.17,.48],[.17,.48],[.12,.76],[-.12,.76]],.025,signal,.435);
 plate(g,[[-.73,1.25],[.73,1.25],[.94,-.65],[.72,-2.2],[-.72,-2.2],[-.94,-.65]],.64,dark,.27);
 plate(g,[[-.64,1.12],[.64,1.12],[.72,-.3],[.48,-1.73],[-.48,-1.73],[-.72,-.3]],.25,ivory,.53);
 const canopy=part(g,new T.SphereGeometry(.69,10,5),glass,0,.51,.85);canopy.scale.set(.76,.53,1.55);
 box(g,.08,.05,1.08,trim,0,.84,.8);
 for(const s of [-1,1]){
  const wing=new T.Group();wing.position.set(s*.65,.05,.4);g.add(wing);wings.push(wing);
  plate(wing,[[0,.83],[s*.67,.57],[s*2.38,-.75],[s*2.52,-1.45],[s*.68,-1.22],[0,-.83]],.20,ivory,.10);
  plate(wing,[[s*.28,.43],[s*.69,.33],[s*2.41,-.86],[s*2.48,-1.30],[s*1.84,-1.19]],.07,team,.17);
  plate(wing,[[s*.35,-.48],[s*1.95,-1.08],[s*2.12,-1.28],[s*.35,-.95]],.045,dark,.15);
 plate(wing,[[s*1.76,-.35],[s*1.92,-.44],[s*2.16,-1.19],[s*1.99,-1.16]],.025,signal,.19);
  box(wing,.19,.09,.44,light,s*2.35,.03,-1.17);box(wing,.18,.045,.64,trim,s*1.44,.19,-.88);
  const pod=new T.Group();pod.position.set(s*.97,-.06,-.7);g.add(pod);pods.push(pod);
  plate(pod,[[-.38,1.18],[.38,1.18],[.48,.56],[.44,-1.48],[-.44,-1.48],[-.48,.56]],.67,team,.44);
  box(pod,.60,.12,1.55,ivory,0,.47,-.25);box(pod,.45,.31,.48,dark,0,.01,1.09);
  for(let j=0;j<3;j++)box(pod,.42,.035,.08,gun,0,.54,-.35-j*.19);
  const nozzle=part(pod,new T.CylinderGeometry(.34,.42,.38,10),gun,0,0,-1.48);nozzle.rotation.x=Math.PI/2;
  const core=part(pod,new T.CylinderGeometry(.28,.28,.13,10),light,0,0,-1.70);core.rotation.x=Math.PI/2;
  const flame=part(pod,plumeGeo,enemy?exhaustRed:exhaust,0,0,-2.4);flame.rotation.x=-Math.PI/2;flame.castShadow=false;plumes.push(flame);
  const fin=new T.Group();fin.position.set(s*1.03,.38,-1.25);g.add(fin);fins.push(fin);
  const finBody=box(fin,.15,1.05,1.14,team,0,.38,0);finBody.rotation.x=-.30;box(fin,.17,.15,.58,ivory,0,.86,-.19);
  const barrel=box(g,.18,.20,1.10,gun,s*.66,-.19,1.37);barrel.rotation.y=s*.035;
  box(g,.24,.22,.35,dark,s*.66,-.19,1.85);
 }
 g.userData.flightRig={wings,fins,plumes,nose,pods} satisfies FlightRig;return g;
}
export function poseAircraft(g:T.Group,form:number,speed:number,now:number,engine=false){
 const r=g.userData.flightRig as FlightRig|undefined;if(!r)return;
 const fold=T.MathUtils.smoothstep(form,0,.65);
 for(let i=0;i<2;i++){const s=i===0?-1:1;r.wings[i].rotation.y=s*fold*1.02;r.wings[i].rotation.z=-s*fold*.38;r.fins[i].rotation.z=s*(.25+fold*.60);r.pods[i].rotation.x=fold*.72;r.plumes[i].visible=form<.45;r.plumes[i].scale.set(1,(.55+Math.min(1.4,speed/18)*1.3+Math.sin(now*.032+i)*.13)*(engine?1.45:1)*(1-fold*.35),1);}
 r.nose.rotation.x=-fold*.66;
}
