// R12 supplies event metadata, sortie and result. C02 owns the 15 match calls.
// Preserve the standalone Playground and explicit historical voice auditions.
export function commsProfile(url:URL,formal=false){
 const q=url.searchParams,explicit=q.get('comms'),enabled=explicit==='0'?false:explicit==='1'||formal;
 const requested=q.get('voicePool'),pool=requested==='r8'||requested==='r12'||requested==='r4'?requested:explicit==='1'?'r4':formal?'r12':'r4';
 return {enabled,pool};
}
export function productionCommsProfile(url=new URL(location.href)){
 const formal=/\/$|\/index\.html$/.test(url.pathname)||
   (url.pathname.endsWith('/game.html')&&url.searchParams.get('prepare')==='1');
 return commsProfile(url,formal);
}

export function useBattleRadio(url=new URL(location.href)){
 const {enabled,pool}=productionCommsProfile(url);
 const q=url.searchParams,revision=q.get('battleRadio');
 return enabled&&pool==='r12'&&(!q.has('voicePool')||revision==='c01'||revision==='c02');
}
