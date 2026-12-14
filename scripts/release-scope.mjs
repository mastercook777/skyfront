// Minimum test scope derived from the exact merge-tree diff. Unknown paths
// and shared infrastructure fail closed to the full release suite.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export const FULL=['unit','runtime','comms','lock','live-entry','opening','webkit','visual'];
const shared=/^(?:\.github\/|scripts\/(?:release-|jsd-|copy-runtime|build-)|(?:index|game|sortie|hangar)\.html$|(?:vite\.config|playwright\.|tsconfig|package-lock)|src\/(?:entry\.ts|scene-scope|scene-transit|runtime-audio|asset-network|live-entry-clock|battle-sortie-audio|comms-profile|hub-music|audio\.ts|update\.ts))/;
const docs=/^(?:docs\/|README\.md$|AGENTS\.md$|CHANGELOG\.md$|art\/[^/]+\/README\.md$)/;
const rules=[
 [/^src\/(?:hangar\.css|dialogue-studio\.css|comms-studio\.css|cinematic-studio\.css)$/,1,[]],
 [/^(?:src\/(?:lock-display|special-weapon|battle-mouse|missile-trail|fx|weapons|war|hero)(?:\.|-)|e2e\/missile-lock-prewarm\.spec\.ts$)/,2,['lock','runtime']],
 [/^(?:src\/(?:simulator|sim\.ts|sim\.test\.ts|army|logistics|territory|rival|match|combat|awareness|navigation|repair-sites|tactical-airlift|battle-report|formation|frontline|map|playground|operations|decks)|e2e\/runtime\.spec\.ts$)/,2,['runtime']],
 [/^src\/main\.ts$/,2,['runtime','lock','comms','live-entry','visual']],
 [/^(?:src\/(?:live-comms|live-sortie|comms-sortie|dialogue-motion|dialogue-painted|dialogue-pilot|battle-voice|battle-sortie-timeline)|e2e\/comms-live\.spec\.ts$|public\/voice-lab\/)/,2,['comms','live-entry']],
 [/^(?:src\/(?:op|sortie|title|dialogue|battle-sortie-studio)|public\/op\/|e2e\/(?:opening|sortie|dialogue|title-webkit)\.spec\.ts$|(?:op|dialogue|comms|battle-sortie)\.html$)/,2,['opening','webkit','comms']],
 [/^(?:src\/hangar|public\/hub\/)/,2,['runtime','live-entry']],
 [/^(?:src\/(?:style\.css|hud|unit-health|hero-health|layout|immersive|mech|vehicle|gait|stance|transformation|world|warfield|terrain|city|vegetation|bridge|facilities|render-style|unit-art|equipment)|public\/ui\/|scripts\/(?:pose|mobile-hud|result|visual|warfield|army|lab)-review\.mjs$)/,2,['visual','runtime']],
 [/^e2e\/live-entry\.spec\.ts$/,2,['live-entry']],
];
export function classify(paths,{packageVersionOnly=true,raise=1,full=false}={}){
 const suites=new Set(['unit']);let level=1;const reasons=[];
 if(full){level=3;reasons.push('full audit or infrastructure bootstrap');}
 for(const path of paths){
  if(path==='package.json'){if(!packageVersionOnly){level=3;reasons.push(path+' dependencies/scripts');}continue;}
  if(docs.test(path))continue;
  if(shared.test(path)){level=3;reasons.push(path+' shared infrastructure');continue;}
  const rule=rules.find(([pattern])=>pattern.test(path));
  if(!rule){level=3;reasons.push(path+' unclassified');continue;}
  const [,minimum,required]=rule;
  level=Math.max(level,minimum);for(const suite of required)suites.add(suite);reasons.push(path+' L'+minimum);
 }
 if(![1,2,3].includes(raise))throw Error('Invalid requested minimum');
 level=Math.max(level,raise);
 if(level===2&&suites.size===1)suites.add('runtime');
 return {level:'L'+level,suites:level===3?[...FULL]:FULL.filter(x=>suites.has(x)),reasons};
}
function git(...args){return execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});}
function packageWithoutVersion(ref){const p=JSON.parse(git('show',ref+':package.json'));delete p.version;return JSON.stringify(p);}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [base,head,branch='',mode='']=process.argv.slice(2);
 if(!/^[a-f0-9]{40}$/.test(base)||!/^[a-f0-9]{40}$/.test(head))throw Error('Exact base and candidate SHA required');
 const paths=git('diff','--name-only','--no-renames','-z',base,head).split('\0').filter(Boolean);
 const raise=branch.startsWith('release/l3-')?3:branch.startsWith('release/l2-')?2:1;
 const plan=classify(paths,{raise,full:mode==='full',packageVersionOnly:packageWithoutVersion(base)===packageWithoutVersion(head)});
 console.log(JSON.stringify(plan));
}
