// P01-R7 is an explicit opt-in; the ordinary game and R4 experiment stay intact.
export type BattleVoiceVariant={id:string;eventId?:string;phase:string};
export function battleVoicePool<T extends BattleVoiceVariant>(rows:Iterable<T>,event:string):T[]{
 return Array.from(rows).filter(row=>row.phase==='battle'&&(row.eventId??row.id)===event);
}
export class BattleVoicePicker{
 private last=new Map<string,string>();
 constructor(private random:()=>number=Math.random){}
 pick<T extends BattleVoiceVariant>(event:string,pool:readonly T[]):T|undefined{
  if(!pool.length)return undefined;
  const different=pool.filter(row=>row.id!==this.last.get(event));
  const choices=different.length?different:pool;
  return choices[Math.min(choices.length-1,Math.max(0,Math.floor(this.random()*choices.length)))];
 }
 played(event:string,id:string){this.last.set(event,id);}
 reset(){this.last.clear();}
}
