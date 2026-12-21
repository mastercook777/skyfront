// Only the ordinary player document owns the persistent Campaign.
// Studios and the separate review journals retain their original cuts.
export function playerEntry(url:Pick<Location,'pathname'|'search'>){
 const preview=new URLSearchParams(url.search).get('preview');
 return /\/(?:index\.html)?$/.test(url.pathname)&&(!preview||preview==='title');
}
export const campaignRelease=typeof location!=='undefined'&&playerEntry(location);
export const chinese=campaignRelease&&new URLSearchParams(location.search).get('lang')==='zh';
