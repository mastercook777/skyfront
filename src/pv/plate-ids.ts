import {director} from './director';
export const plateIDs:Record<number,string[]>={
 4:['CG01'],5:['CG02'],6:['CG03'],7:['CG04'],8:['CG05'],10:['CG06'],11:['CG07'],12:['CG04'],
 14:['CG08'],15:['CG09'],17:['CG10'],19:['CG11'],20:['FIELD'],21:['FIELD'],22:['CG12'],
 24:['CG13','CG13b'],25:['CG14','CG14b'],26:['CG15','CG15b'],28:['CG15c']
};
// Original pairs remain available to the P1 archive. Only plates=1 uses this list.
export const actingIDs:Record<number,string[]>={
 2:['dawn'],3:['dawn'],4:['dawn'],5:['CG02','dawn'],9:['CG05'],
 17:['CG10','afterglow'],21:['apron'],22:['CG12','witness'],23:['dawn','voyager'],
 24:['rail','bayClean','CG13b','offer','arms'],
 25:['RoseConsole','keys','bridgeClean','turn'],
 26:['bayClean','lift','don','between','dock',...(director?['dawn']:[])],27:['span'],28:['CG15c','throttle']
};
const details=new Set(['dawn','liner','apron','voyager','dock','span','throttle']);
const cels=new Set(Object.values(actingIDs).flat().filter(k=>!k.startsWith('CG')));
const direction=new Set(['terrain','passenger','offer','afterglow']);
export const needsMap=(n:number)=>n>=9&&n<=13||n===27;
export function reviewIDs(n:number){
 const list=actingIDs[n]??plateIDs[n]??[];
 return needsMap(n)?[...list,'terrain']:list;
}
export const platePath=(id:string)=>'./pv-review/'+(direction.has(id)?'p6':details.has(id)?'p5':cels.has(id)?'acting':(['CG04','CG08','CG12'].includes(id)?'r2':'plates'))+'/'+id+'.webp';
export function pose(n:number,p:number){
 const ids=plateIDs[n];
 if(!ids)return;
 return ids[ids.length===2&&p>=({24:.54,25:.47,26:.227}[n]??1)?1:0];
}
