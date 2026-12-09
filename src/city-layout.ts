export type Structure={x:number;z:number;w:number;d:number;floors:number;kind:'apartments'|'warehouse'|'residential'};
export const citySites:Structure[]=[];
for(const side of [-1,1])for(const edge of [-1,1]){
 citySites.push({x:side*24,z:edge*35.7,w:4.5,d:3.8,floors:3,kind:'residential'},
 {x:side*31,z:edge*36.4,w:5,d:4.3,floors:5,kind:'apartments'},
 {x:side*39,z:edge*35.8,w:6.1,d:4.2,floors:2,kind:'warehouse'});
 citySites.push({x:side*28,z:edge*15.2,w:4.8,d:4.2,floors:4,kind:'apartments'},{x:side*36,z:edge*16.1,w:6,d:4.4,floors:2,kind:'warehouse'});
}
// Height covers the roof equipment as well as the main shell.
export const structureHeight=(s:Structure)=>s.floors*.99+.90;
