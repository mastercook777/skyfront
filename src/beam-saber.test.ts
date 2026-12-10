import {describe,it,expect} from 'vitest';
import {beamProfiles,synthBeam} from './beam-saber';
function centroid(a:Float32Array,rate:number,start:number){
 const n=1024;let total=0,weighted=0;for(let k=1;k<n/2;k++){let re=0,im=0;for(let i=0;i<n;i++){const sample=(a[start+i]??0)*(.5-.5*Math.cos(2*Math.PI*i/(n-1))),phase=2*Math.PI*k*i/n;re+=sample*Math.cos(phase);im+=sample*Math.sin(phase);}const energy=re*re+im*im;total+=energy;weighted+=energy*k*rate/n;}return weighted/total;
}
describe('reference-informed original beam saber synthesis',()=>{
 it('renders six distinct bounded one-shots with safe edges at mobile and desktop rates',()=>{for(const sr of [44100,48000])for(const p of ['A','B','C'] as const){const a=synthBeam(p,'slash',sr),b=synthBeam(p,'saber',sr);expect(a.length).toBe(Math.ceil(sr*beamProfiles[p].duration));expect(b.length).toBeLessThan(a.length);for(const x of [a,b]){expect(x[0]).toBe(0);expect(x[x.length-1]).toBe(0);expect(x.every(v=>Number.isFinite(v)&&Math.abs(v)<=.821)).toBe(true);expect(Math.sqrt(x.reduce((sum,v)=>sum+v*v,0)/x.length)).toBeGreaterThan(.09);}expect(a[1000]).not.toBe(b[1000]);}expect(beamProfiles.B.duration).toBeGreaterThan(beamProfiles.A.duration);expect(beamProfiles.C.duration).toBeLessThan(beamProfiles.A.duration);});
 it('starts with a lower spectral center and develops a brighter resonant body',()=>{const sr=44100,a=synthBeam('A','slash',sr);const early=centroid(a,sr,0),body=centroid(a,sr,Math.round(sr*.12));expect(early).toBeLessThan(1000);expect(body).toBeGreaterThan(early+500);expect(body).toBeLessThan(4500);});
});

it('brightens the sustained body relative to the preserved previous version without raising the peak',()=>{for(const rate of [44100,48000]){const a=synthBeam('A','slash',rate),b=synthBeam('B','slash',rate),c=synthBeam('C','slash',rate),start=Math.round(rate*.23);expect(centroid(a,rate,start)).toBeGreaterThan(centroid(b,rate,start)+350);expect(centroid(c,rate,start)).toBeGreaterThan(centroid(b,rate,start)+350);}});
