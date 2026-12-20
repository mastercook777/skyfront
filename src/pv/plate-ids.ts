export const plateIDs:Record<number,string[]>={
 4:['CG01'],5:['CG02'],6:['CG03'],7:['CG04'],8:['CG05'],10:['CG06'],11:['CG07'],12:['CG04'],
 14:['CG08'],15:['CG09'],17:['CG10'],19:['CG11'],20:['FIELD'],21:['FIELD'],22:['CG12'],
 24:['CG13','CG13b'],25:['CG14','CG14b'],26:['CG15','CG15b'],28:['CG15c']
};
export const platePath=(id:string)=>'./pv-review/'+(['CG04','CG08','CG12'].includes(id)?'r2':'plates')+'/'+id+'.webp';
export function pose(n:number,p:number){
 const ids=plateIDs[n];
 if(!ids)return;
 return ids[ids.length===2&&p>=({24:.54,25:.47,26:.227}[n]??1)?1:0];
}
