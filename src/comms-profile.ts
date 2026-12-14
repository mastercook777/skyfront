// Official single-document game defaults to the producer-approved R12 pack.
 // Historical labs retain explicit comparisons; direct Playground remains quiet.
export function commsProfile(url:URL,formal=false){
 const q=url.searchParams,explicit=q.get('comms'),enabled=explicit==='0'?false:explicit==='1'||formal;
 const requested=q.get('voicePool'),pool=requested==='r8'||requested==='r12'||requested==='r4'?requested:explicit==='1'?'r4':formal?'r12':'r4';
 return {enabled,pool};
}
export function productionCommsProfile(url=new URL(location.href)){
 const formal=/\/$|\/index\.html$/.test(url.pathname);
 return commsProfile(url,formal);
}
