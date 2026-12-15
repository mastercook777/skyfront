import {bend,type Lock} from './wind';

type C=CanvasRenderingContext2D;
const palettes={
 rose: ['#39212f','#623c4c','#986173','#c48b99','#efb7bb','#ffe3db'],
 mauve:['#2c1c2c','#503144','#805166','#aa7489','#d9a0ac','#ffcfcc'],
 wine: ['#241829','#402a3b','#623c51','#84566d','#bc8592','#e7acb6'],
};
// Sample a smooth spine and its normal in the same parameterization for ink,
// shadow and highlights. All converge on the very same tip.
function spine(lock:Lock,age:number,still:boolean){
 const axis=bend(lock,age,still),n=axis.length-1;
 const samples=[];
 for(let j=0;j<=n*8;j++){
  const i=Math.min(n-1,Math.floor(j/8)),u=j/8-i;
  const a=axis[Math.max(0,i-1)],b=axis[i],c=axis[i+1],d=axis[Math.min(i+2,n)];
  const k1=u*(1-u)*(1-u)*.5,k2=u*u*(u-1)*.5,k3=u*u*(3-2*u);
  const v1=(1-u)*(1-3*u)*.5,v2=u*(3*u-2)*.5,v3=6*u*(1-u);
  const coord=(f:'x'|'y'|'w')=>b[f]+(c[f]-a[f])*k1+(d[f]-b[f])*k2+(c[f]-b[f])*k3;
  const slope=(f:'x'|'y')=>(c[f]-a[f])*v1+(d[f]-b[f])*v2+(c[f]-b[f])*v3;
  const dx=slope('x'),dy=slope('y'),m=lock.edge*coord('w')*.5/Math.hypot(dx,dy);
  samples.push({x:coord('x'),y:coord('y'),nx:-dy*m,ny:dx*m});
 }
 return samples;
}
export function silk(c:C,lock:Lock,age:number,still:boolean){
 const p=palettes[lock.paint],s=spine(lock,age,still),n=s.length-1;
 const a=s[0],b=s[n];
 const gradient=c.createLinearGradient(a.x,a.y,b.x,b.y);
 gradient.addColorStop(0,p[1]);gradient.addColorStop(.31,p[2]);
 gradient.addColorStop(.61,p[2]);gradient.addColorStop(1,p[1]);
 function band(from:number,to:number,left:number,right:number,taper:number,color:string|CanvasGradient,alpha:number,slant=0){
  const start=Math.round(from*n),end=Math.round(to*n);
  const path=new Path2D();
  for(let i=start;i<=end;i++){
   const q=s[i],t=(i-start)/(end-start),f=1-4*t*(1-t);
   const v=left+(right-left)*.5*taper*f+slant*t;
   path.lineTo(q.x+q.nx*v,q.y+q.ny*v);
  }
  for(let i=end;i>=start;i--){
   const q=s[i],t=(i-start)/(end-start),f=1-4*t*(1-t);
   const v=right-(right-left)*.5*taper*f+slant*t;
   path.lineTo(q.x+q.nx*v,q.y+q.ny*v);
  }
  path.closePath();c.globalAlpha=alpha;c.fillStyle=color;c.fill(path);return path;
 }
 c.save();
 const boundary=band(0,1,-1,1,0,gradient,1);
 c.save();c.clip(boundary);
 band(0,1,-1.24,-.26,.42,p[1],.87,.35);
 band(.08,.94,-.86,-.62,.96,p[0],.57,.48);
 band(0,1,-.16,1.18,.56,p[3],.76,-.24);
 band(.19,.96,-.17,.38,1,p[2],.53,-.22);
 band(.04,.96,.6,1.15,.74,p[4],.88,-.18);
 band(.17,.83,.86,.99,1,p[5],.94,-.06);
 band(.07,.84,.17,.29,1,p[1],.43,-.41);
 band(.23,.73,.35,.43,1,p[5],.64,-.23);
 band(.28,.51,.47,.88,1,p[5],.69,-.15);
 band(.34,.53,.16,.38,1,p[4],.89,.13);
 band(.4,.46,.06,.16,1,p[5],.73,.1);
 band(.21,.67,.52,.64,1,p[4],.76,-.32);
 band(.24,.49,-.33,-.17,1,p[3],.73,.25);
 band(.38,.68,-.06,.01,1,p[4],.69,-.08);
 band(.09,.6,-.64,-.56,1,p[0],.38,.32);
 band(.58,.93,-.27,-.14,1,p[4],.5,-.24);
 c.restore();c.lineWidth=1.36;c.lineJoin='round';c.strokeStyle=p[0];c.stroke(boundary);c.restore();
}
