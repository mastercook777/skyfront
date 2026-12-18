// R12 supplies event metadata and sortie. P02-R7 owns the live report. C02 owns the 15 match calls.
// Preserve the standalone Playground and explicit historical voice auditions.
export function commsProfile(url:URL,formal=false){
 const q=url.searchParams,explicit=q.get('comms'),enabled=explicit==='0'?false:explicit==='1'||formal;
 const requested=q.get('voicePool'),pool=requested==='r8'||requested==='r12'||requested==='r4'?requested:explicit==='1'?'r4':formal?'r12':'r4';
 return {enabled,pool};
}
export function productionCommsProfile(url=new URL(location.href)){
 const formal=url.pathname.endsWith('/breakwater.html')||/\/$|\/index\.html$/.test(url.pathname)||
   (url.pathname.endsWith('/game.html')&&url.searchParams.get('prepare')==='1');
 return commsProfile(url,formal);
}

export function useBattleRadio(url=new URL(location.href)){
 const {enabled,pool}=productionCommsProfile(url);
 const q=url.searchParams,revision=q.get('battleRadio');
 return enabled&&pool==='r12'&&(!q.has('voicePool')||revision==='c01'||revision==='c02');
}

// A live match can start in the single-document runtime, by direct launch,
// or from either frame's battle page. Keep the comparison labs isolated.
export function useDebrief(url:URL){
 const q=url.searchParams;
 if(q.get('sim')==='1')return false;
 if(q.get('resultReview')==='1'||q.get('resultReview')==='match')return true;
 if(q.has('voicePool')||q.has('battleRadio')||q.get('comms')==='1')return false;
 return url.pathname.endsWith('/breakwater.html')||/\/$|\/index\.html$/.test(url.pathname)||
  (url.pathname.endsWith('/game.html')&&(q.get('prepare')==='1'||q.get('deploy')==='hub'))||
  (url.pathname.endsWith('/game-astra.html')&&q.get('battle')==='1');
}
