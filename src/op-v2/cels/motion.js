// Native portrait space with a transparent margin on each side. Geometry
// and ink registration are evaluated in the same coordinates for both actors.
import {lids} from '../lids';
import {band} from '../fringe';
import {brow} from '../bangs';

export const W=820, PW=W+96, pad=55;
export function make(w,h) {
 const a=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
 a.width=w;a.height=h;
 return a.getContext('2d',{willReadFrequently:true});
}
export const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export {lids,band,brow};
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
function curve(table,y,k){
 let i=0;while(i<table.length-2&&table[i+1][0]<y)i++;
 const a=table[Math.max(0,i-1)],b=table[i],c=table[i+1],d=table[Math.min(table.length-1,i+2)];
 const h=c[0]-b[0],u=clamp((y-b[0])/h),v=1-u;
 return b[k]+(c[k]-b[k])*u*u*(3-2*u)+u*v*h*(v*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0]));
}
// time, wind pressure, crest travelling through the outer bend, tip return.
// Each gust has a different breakdown. The first tail folds back while
// the hair above it is already falling. Wind never fully disappears.
const poses=[
 [-.6,.13,.09,-.06],[0,.17,.15,0],[.52,.23,.18,.12],[.9,.15,.16,-.11],
 [1.28,.44,.21,.08],[1.72,.96,.63,.4],[2.02,.88,.97,.73],
 [2.28,.56,.85,.93],[2.55,.39,.48,.35],[2.85,.53,.38,-.63],
 [3.13,.47,.54,-.36],[3.52,.21,.35,.19],[4.02,.09,.12,-.08],
 [4.62,.19,.11,-.19],[5.04,.14,.16,.08],[5.55,.24,.15,0],
 [6.08,.62,.41,.35],[6.4,.47,.61,.46],[6.84,.26,.31,-.39],
 [7.16,.43,.26,-.12],[7.64,.82,.56,.35],[8.03,.93,.85,.69],
 [8.45,.76,.92,.85],[8.96,.39,.63,.17],[9.37,.23,.34,-.54],
 [9.74,.31,.23,-.14],[10.18,.2,.29,.21],[10.82,.1,.14,-.09],
 [11.4,.13,.09,-.06],[12,.17,.15,0],[12.52,.23,.18,.12]
];
function gust(t,k=1){return curve(poses,((t%12)+12)%12,k)}
const tau=Math.PI*2;
// Three distinct fronts and one shorter catch. The first front reaches
// the actors under the title reveal. Ghost keys keep the join C1 continuous.
const fronts=[
 [-.52,.16,.22,-.13],[0,.32,.19,.06],[.52,.96,.62,.47],
 [.81,.88,.99,.79],[1.1,.61,.83,.91],[1.39,.37,.5,.26],
 [1.72,.57,.4,-.56],[2.12,.42,.57,-.18],[2.61,.18,.27,.15],
 [3.03,.26,.18,-.08],[3.51,.72,.41,.34],[3.89,.85,.78,.74],
 [4.24,.53,.84,.54],[4.57,.33,.56,-.33],[5.04,.46,.3,-.54],
 [5.46,.24,.38,.07],[5.97,.15,.16,.12],[6.39,.37,.22,.21],
 [6.83,.69,.56,.46],[7.18,.47,.66,.11],[7.52,.58,.4,-.36],
 [7.91,.98,.73,.52],[8.28,.9,.98,.87],[8.72,.61,.8,.53],
 [9.12,.35,.53,-.49],[9.56,.21,.34,-.24],[9.93,.31,.23,.19],
 [10.28,.59,.37,.28],[10.65,.36,.54,.12],[11.02,.21,.34,-.36],
 [11.48,.16,.22,-.13],[12,.32,.19,.06],[12.52,.96,.62,.47]
];
export function windFor(strong,rose){
 if(!strong)return gust;
 // Logo leads the cast by two beats. Peak as Rose becomes fully visible.
 const lag=1.48+(rose?.105:0);
 return (t,k=1)=>curve(fronts,(((t-lag)%12)+12)%12,k);
}

function afterSwing(l,u,ts,wind,dv){
 if(!l.loose)return 0;
 const phase=l.phase, swing=Math.sin(tau*ts*18/12+phase-2.5*u)+.32*Math.sin(tau*ts*29/12+phase*2-4*u);
 return u**3*(.023+.062*Math.abs(dv)+.039*Math.max(0,wind))*swing
}

const hz=120,frames=12*hz;
function bake(l,gust){
 const {knots,phase,delay,travel,eddy}=l;
 l.angles=knots.map((p,i)=>{
  if(!i)return null;
  const u=i/(knots.length-1),prev=knots[i-1],dx=p[0]-prev[0],dy=p[1]-prev[1];
  const a0=Math.atan2(dy,dx),len=Math.hypot(dx,dy);
  const rate=tau*l.hz*(1.28-.39*u);
  const a=new Float32Array(frames),b=new Float32Array(frames);
  let theta=0,v=0;
  for(let k=-frames;k<frames;k++){
   const t=k/hz-delay-u*travel;
   const flow=gust(t),fade=gust(t-.13,3),change=gust(t+.14)-gust(t-.16);
   const flurry=.08+.17*flow+.20*Math.abs(change);
   const wave=Math.sin(t*tau*9/12+phase-2.3*u)+.48*Math.sin(t*tau*16/12-1.37*phase-3*u);
   const tip=clamp((u-.52)/.48);
   const push=(flow-.08)+.42*change+.24*fade*tip+eddy*wave*flurry*(.38+tip);
   const curl=tip*tip*eddy*(.38*Math.sin(6*u-1.7*phase+t*tau*7/12)+.6*change-.3*fade);
   const target=(push+curl)*p[3]*Math.PI/180;
   v+=(rate*rate*(target-theta)-2*l.damp*rate*v)/hz;
   theta+=v/hz;
   if(k>=0){
    a[k]=theta;
    b[k]=u*(.17*Math.sin(t*tau*5/12+phase-3*u)+.14*flow);
   }
  }
  return {a,b,a0,len}
 })
}
function bend(l,t){
 let k=(t*hz%frames+frames)%frames,j=Math.floor(k),u=k-j;
 const read=A=>A[j]+(A[(j+1)%frames]-A[j])*u;
 let [x,y,w]=l.knots[0],z=0;
 const out=[{x,y,z,w}];
 for(let i=1;i<l.knots.length;i++){
  const {a,b,a0,len}=l.angles[i],angle=a0+read(a),tilt=read(b),s=len*Math.cos(tilt);
  x+=s*Math.cos(angle);y+=s*Math.sin(angle);z+=len*Math.sin(tilt);
  const twist=.75*tilt+.32*Math.sin(i*.77+t*tau/4+l.phase);
  out.push({x,y,z,w:l.knots[i][2]*(.62+.38*Math.cos(twist))});
 }
 return out;
}
function pilotPose(l,t,gust){
 const f=t*hz,k=Math.floor(f)%frames,next=(k+1)%frames;
 const at=a=>a[k]+(a[next]-a[k])*(f-Math.floor(f));
 let [x,y]=l.knots[0],z=0;
 const out=[{x,y,z,dx:0,dy:0,turn:0,lean:0,light:0}];
 for(let i=1;i<l.knots.length;i++){
  const {a,b,a0,len}=l.angles[i],u=i/(l.knots.length-1);
  const timing=t-l.delay-u*l.travel,w=gust(timing),dv=gust(timing+.16)-gust(timing-.16);
  const angle=at(a)+afterSwing(l,u,timing,w,dv),bank=at(b)*(l.loose?1.04:.72);
  const turn=u*(l.loose?1.44:1.18)*(.31*Math.sin(timing*tau*6/12+l.phase-2*u)+.52*dv+.42*w*Math.cos(l.phase+3*u)+.32*bank);
  const s=len*Math.cos(bank);
  x+=Math.cos(a0+angle)*s;y+=Math.sin(a0+angle)*s;z+=len*Math.sin(bank);
  const [X,Y]=l.knots[i];
  out.push({x,y,z,dx:x-X,dy:y-Y,turn,lean:angle,light:Math.sin(1.4*turn+.12)*.8+.18*dv});
 }
 return out
}
// Cache registration weights. Tips have their own short chain; the dense
// crown shares only a small amount of secondary motion between neighbors.
function plane(x0,y0,x1,y1,step,fn,mask,offset=0){
 const rows=[];
 for(let y=y0;y<=y1;y+=step){
  const row=[];
  for(let x=x0;x<=x1;x+=step)row.push({x,y,local:fn(x,y)});
  rows.push(row);
 }
 if(mask){
  const points=[],indices=[];
  const index=p=>p.slot??(p.slot=points.push(p)-1);
  for(let j=1;j<rows.length;j++)for(let i=1;i<rows[j].length;i++){
   const a=rows[j-1][i-1],b=rows[j-1][i],c=rows[j][i],d=rows[j][i-1];
   let covered=false;
   for(let y=a.y+offset-1;y<=c.y+offset+1&&!covered;y++)
    for(let x=a.x-1;x<=c.x+1;x++)if(mask[((y+1)*(W+2)+x+1)*4+3]){covered=true;break}
   if(covered)indices.push(index(a),index(b),index(c),index(d))
  }
  return {points,indices}
 }
 return rows
}
function nativeTexture(c){
 const raw=c.getImageData(-1,-1,W+2,962).data;
 for(let i=0;i<raw.length;i+=4){const alpha=raw[i+3]/255;for(let n=0;n<3;n++)raw[i+n]*=alpha}
 return raw
}
function mapLayer(grid,pose,tex,dest,fn){
 if(grid.points){
  const row=grid.points.map(p=>fn(p,pose)),k=grid.indices;
  for(let i=0;i<k.length;i+=4){
   const a=row[k[i]],b=row[k[i+1]],c=row[k[i+2]],d=row[k[i+3]];
   triangle(dest,tex,a,b,c);triangle(dest,tex,c,d,a)
  }
  return
 }
 let prev;
 for(let i=0;i<grid.length;i++){
  const row=grid[i].map(p=>fn(p,pose));
  if(prev)for(let j=1;j<row.length;j++){
   const a=prev[j-1],b=prev[j],d=row[j-1],e=row[j];
   triangle(dest,tex,a,b,e);triangle(dest,tex,e,d,a);
  }
  prev=row
 }
}
function triangle(dst,src,A,B,C){
 const [x,y,s,t]=A,dx=B[0]-x,dy=B[1]-y,ex=C[0]-x,ey=C[1]-y;
 const area=dx*ey-dy*ex;if(Math.abs(area)<.0001)return;
 const sx=((B[2]-s)*ey-(C[2]-s)*dy)/area,sy=((C[2]-s)*dx-(B[2]-s)*ex)/area;
 const tx=((B[3]-t)*ey-(C[3]-t)*dy)/area,ty=((C[3]-t)*dx-(B[3]-t)*ex)/area;
 const lit=A.length>4;const dl=B[4]-A[4],el=C[4]-A[4],lx=(dl*ey-el*dy)/area,ly=(el*dx-dl*ex)/area;
 const ymin=Math.max(0,Math.ceil(Math.min(y,B[1],C[1])-.5)),ymax=Math.min(960,Math.ceil(Math.max(y,B[1],C[1])-.5));
 for(let v=ymin;v<ymax;v++){
  const Y=v+.5;let lo=1e6,hi=-1e6;
  for(let n=0;n<3;n++){
   const p=n===0?A:n===1?B:C,q=n===0?B:n===1?C:A;
   if((p[1]<=Y)===(q[1]<=Y))continue;
   const u=p[0]+(Y-p[1])*(q[0]-p[0])/(q[1]-p[1]);lo=Math.min(lo,u);hi=Math.max(hi,u)
  }
  let u=Math.max(-80,Math.ceil(lo-.5)),end=Math.min(W+16,Math.ceil(hi-.5));
  let X=s+sx*(u+.5-x)+sy*(Y-y)-.5,T=t+tx*(u+.5-x)+ty*(Y-y)-.5;
  for(let p=4*(v*PW+u+80);u<end;u++,p+=4,X+=sx,T+=tx){
   if(X<-.5||X>=W-.5||T<0||T>=960)continue;
   const a=Math.floor(X),b=Math.floor(T),fx=X-a,fy=T-b;
   const h=4*((b+1)*(W+2)+a+1),j=h+4*(W+2);
   const q=(1-fx)*(1-fy),r=fx*(1-fy),m=(1-fx)*fy,n=fx*fy;
   let alpha=src[h+3]*q+src[h+7]*r+src[j+3]*m+src[j+7]*n;
   if(alpha<.5){dst[p+3]=0;continue}
   const z=255/alpha;
   for(let l=0;l<3;l++)dst[p+l]=(src[h+l]*q+src[h+4+l]*r+src[j+l]*m+src[j+4+l]*n)*z;
   if(lit&&alpha>48){
   const glow=(A[4]+lx*(u+.5-x)+ly*(Y-y))*clamp((dst[p]-44)/65)*clamp(alpha/195)*(.98-.63*clamp((dst[p]-180)/61));
   dst[p]+=glow*31;dst[p+1]+=glow*25;dst[p+2]+=glow*22
  }
  dst[p+3]=alpha
  }
 }
}



export { clamp, curve, gust, tau, bake, bend, pilotPose, plane, nativeTexture, mapLayer, triangle };
