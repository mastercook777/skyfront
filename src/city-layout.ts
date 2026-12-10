export type Structure={x:number;z:number;w:number;d:number;floors:number;kind:'apartments'|'warehouse'|'residential'};
export const citySites:Structure[]=[];
for(const side of [-1,1]){
 // North: compact urban district with open east-west road and cross streets.
 citySites.push({x:side*24,z:-35.7,w:4.5,d:3.8,floors:3,kind:'residential'},
 {x:side*31,z:-36.4,w:5,d:4.3,floors:5,kind:'apartments'},
 {x:side*39,z:-35.8,w:6.1,d:4.2,floors:2,kind:'warehouse'},
 {x:side*28,z:-15.2,w:4.8,d:4.2,floors:4,kind:'apartments'},
 {x:side*36,z:-16.1,w:6,d:4.4,floors:2,kind:'warehouse'},
 {x:side*26,z:-21.5,w:4.2,d:3.7,floors:3,kind:'residential'},
 {x:side*36,z:-22.1,w:5.3,d:3.6,floors:2,kind:'warehouse'});
 // South: sparse structures on the outer edge, forest rather than repeated blocks.
 citySites.push({x:side*29,z:36.4,w:4.4,d:3.7,floors:2,kind:'residential'},
 {x:side*38,z:36.2,w:5.1,d:4,floors:2,kind:'warehouse'});
}
// Height covers the roof equipment as well as the main shell.
export const structureHeight=(s:Structure)=>s.floors*.99+.90;

// Visual districts are deliberately different while the accepted solid footprints,
// height envelopes, HP and travel distances remain mirrored.
export type CityStyle='terrace'|'tower'|'market'|'sawtooth'|'depot'|'office';
export function cityStyle(s:Structure):CityStyle{
 if(s.x<0){if(s.kind==='apartments')return 'tower';if(s.kind==='warehouse')return s.z<-30?'market':'depot';return 'terrace';}
 if(s.kind==='apartments')return 'office';if(s.kind==='warehouse')return 'sawtooth';return s.z<-30?'office':'market';
}
export type CityLot={x:number;z:number;w:number;d:number;kind:'court'|'loading'|'parking'};
export const cityLots:readonly CityLot[]=[
 {x:-30.8,z:-33.0,w:16.8,d:3.2,kind:'court'},
 {x:-31.2,z:-19.0,w:15.7,d:2.3,kind:'court'},
 {x:-24.5,z:-16.2,w:2.6,d:4.8,kind:'parking'},
 {x:35,z:-32.8,w:15,d:3.0,kind:'loading'},
 {x:32.1,z:-19.2,w:14.0,d:2.8,kind:'parking'},
 {x:40.3,z:-17,w:2.4,d:5.2,kind:'loading'},
 {x:-29,z:34.0,w:5.6,d:1.8,kind:'court'},
 {x:38,z:33.8,w:5.8,d:1.6,kind:'loading'}
];
export const inCityLot=(x:number,z:number,pad=0)=>cityLots.some(p=>Math.abs(x-p.x)<p.w/2+pad&&Math.abs(z-p.z)<p.d/2+pad);
