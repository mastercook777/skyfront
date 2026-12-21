import {snapshot,readReviewLaunch} from './campaign-progress';
import {sceneCanvas} from './scene-webgl';
import type {Result} from './result-voice';
import {PadInput,connectedPad,padKeys,padLabels,padFocus,padConfirm,padStatus,padClearSelection} from './gamepad';
import './gamepad.css';
import {mountFireControl, renderFireControl} from './bastion/fire-control';
import './bastion/salvo-hud.css';
import {BastionMotion} from './bastion/motion';
import type {BastionFrame as PlayableFrame} from './bastion/rig';
import {Debrief} from './debrief';
import {productionCommsProfile,useDebrief} from './comms-profile';
import {BattleReport,reportMarkup} from './battle-report';
import {enterImmersive,immersiveMessage,landscapeSurface,logicalDelta,stickVector,type ImmersiveHost} from './immersive';
import * as T from 'three';
import {battleAudio,type Sound,type BladeSlot,type BladeEvent,type TransformSlot} from './audio';
import {weapons,type WeaponId} from './weapons';
import {aircraft,world} from './world';
import {SimulatorArena,SIM_BUILD_SECONDS,trainingCameraHalf} from './simulator-arena';
import {courses,parseCourse,courseInfo,courseTargets,flightGates,flightLanding,simReturn,airliftPad,airliftDrop,type CourseId} from './simulator-courses';
import {revealScene} from './scene-transit';
import {CourseObjectives,goals,recordCompleted,inLoadZone,inDropZone,inLandingZone,near,type CourseEvent} from './simulator-objectives';
import {bindReadyRoom} from './hub-music';
import {BattlefieldVegetation} from './vegetation';
import {poseAircraft,aircraftInspectionHalf,aircraftMissileOffset} from './vehicle';
import {TransformationRig} from './transformation';
import {productionBattleVisual} from './battle-frames';
import {BACKSTEP_SPEED,type RetreatController,backstepAdvance} from './astra/backstep';
import {trainingPositions,type SessionMode} from './playground';
import {createMech,poseMech,aimRifle,rifleMuzzle} from './mech';
import {advanceGait,strideRatio,gaitProfile,footContacts} from './gait';
import {Combat} from './combat';
import {warPhase} from './war';
import {incomeFor,hqRepairZone} from './operations';
import {Rival} from './rival';
import {isAir} from './air';
import {cooldownHUD,shiftHUD,cargoHUD,type ActionState} from './hud-state';
import {PRESETS,deckNames,parseDeck,ids,deckWarnings,rivalDeck,parseHubLaunch,parseRematchLaunch,rematchHref,readBattleSetup,saveBattleSetup,isOpponentMode,type Preset} from './decks';
import {Army,deck,airDeck,rocketDeck,combinedAirDeck,heavyDeck,heavyMixedDeck,unitCatalog,helicopter,type Card} from './army';
import {updateUnitHealth} from './unit-health';
import {CivilianDistrict} from './city';
import {createHeroHealth} from './hero-health';
import {Hero,baseHeroHP,type HeroFrame,heroDeckForFrame,milestones,type UpgradeId} from './hero';
import {Awareness,drawMinimap,formatTime} from './awareness';
import {frontStatus} from './frontline';
import {cardArt} from './hero-icons';
import {HERO_REPAIR_RATE} from './repair-sites';
import {SUPPLY_LINK_SECONDS,Territory,nearestLane} from './territory';
import {bindBattleMouse} from './battle-mouse';
import {LockOnWeapon,SpecialWeaponInput,LOCK_RANGE} from './special-weapon';
import {FullSalvoWeapon,FULL_SALVO_SECONDS,salvoPoint,sweepAngle,salvoRecoil,salvoDragHeading,salvoBackstepBlend} from './bastion/full-salvo';
import {LockDisplay} from './lock-display';
import {POST_X,HQ_X,FIELD_X,FIELD_Z,LIMIT_X,LIMIT_Z,walkable,safeStep,groundY,cityFlightHeight} from './map';
import type {LossRig} from './hero-disable';
import {HeroCrash} from './hero-crash';
import './respawn.css';
import './squad.css';
import {squadRings} from './squad-rings';
import {squadHud} from './squad-hud';
import {renderBattleAlert} from './battle-alert';
import {applyArmorUpgrade,Match,HQ_HP,MATCH_SECONDS} from './match';
import {defaults,start,step,PILOT_TICK,PilotPresentation,type Config,type Vec} from './sim';
import {LiveSortie} from './live-sortie';
import {valleyEntry,valleyFlight,liveEntryPose,LIVE_REVEAL,LIVE_END,entryFlightPose} from './live-entry-pose';
import {battleRenderRatio} from './live-entry-clock';
import {BattleBoundary} from './battle-boundary';
import {createEntryScenery,LiveEntryWake} from './entry-scenery';

import {configureBattleLighting,configureSurfaceSampling} from './render-style';
import {parseLayout,resolveLayout,type LayoutPreference} from './layout';
import {newerVersion,updateUrl,updateAction,fetchRelease,UPDATE_PARAM} from './update';
import {liveFront,updateLiveHQ,liveUnitCard,liveHero,liveEconomy,livePost,liveStickArt,liveMapFrame,updateLiveMeter,updateLiveCargo,slashes,logisticsArrow,meter} from './hud-clite';
declare const __SKYFRONT_VERSION__:string;
import {transitionTo} from './scene-transit';
import {SceneScope} from './scene-scope';
import {strategyOptions} from './rival-strategy';
import {F0Probe,F0_CHECKS,F0_SEED,F0_REFERENCE_VERSION,F0_REFERENCE_COMMIT,F0_FRIENDS,F0_ENEMIES,F0_DROP,f0Camera,f0Random,f0LegalLayout,type F0Options,type F0View} from './campaign-f0';
type GroundTrial={pose:typeof poseMech;groundSpeed?(base:number):number;advance?(phase:number,distance:number,stride:number):number;plant?(m:ReturnType<typeof createMech>,phase:number,dt:number):void;start:Vec;rate:number;reset():void;redraw():boolean;input(dt:number,manual:boolean,ground:boolean,ready:boolean):Vec|undefined};
type BattleGroundMotion={pose:typeof poseMech;setBackstep?(weight:number):void;plant(m:ReturnType<typeof createMech>,phase:number,dt:number):void;advance(phase:number,distance:number,stride:number):number;resetContact():void};
type PlayableLabRig=LossRig&{muzzles:T.Object3D[];salvoPorts?:T.Object3D[][];advance?(phase:number,distance:number,stride:number):number;update(form:number,phase?:number,stride?:number,aim?:number|null,frame?:PlayableFrame):void};
export type PracticeReview={rate:number;bastionDemo?:boolean;run?:(distance:number,drawSaber?:boolean)=>void};
export type BattleMechVisual={frame?:HeroFrame;review?:PracticeReview;createPlayable?:()=>PlayableLabRig;backstepPreview?:boolean;createRetreat?:()=>RetreatController;trial?:GroundTrial;createGroundMotion?:()=>BattleGroundMotion;create:typeof createMech;pose:typeof poseMech;aircraft?:()=>T.Group;matchForms?:(plane:T.Group,mech:ReturnType<typeof createMech>)=>void;packForm?:(bridge:TransformationRig)=>void};
export async function mountBattle(scope:SceneScope,route=new URL(location.href),mechVisual:BattleMechVisual=productionBattleVisual(route.searchParams,scope.departureLink?.frame),campaignF0?:F0Options){
 if(campaignF0&&scope.runtime)throw Error('Campaign F0 is standalone only');
 if(campaignF0&&!f0LegalLayout())throw Error('F0 fixture contains blocked terrain');
 const f0Probe=campaignF0?new F0Probe():null;let f0View:F0View=campaignF0?.view??'reference',f0Rng=f0Random(),f0Pitch=50;
 let f0ViewHistory:{at:number;view:F0View}[]=[];let f0Render=()=>{};
const battleFrame=mechVisual.frame??'vanguard',initialHeroHP=baseHeroHP(battleFrame);
const rematch=scope.runtime?parseRematchLaunch(route.searchParams):null;
const rivalFrame:HeroFrame=rematch?.rivalFrame??(route.searchParams.get('rival')==='bastion'?'bastion':'vanguard');
const simRequested=route.searchParams.get('sim')==='1';let simCourse=parseCourse(route.searchParams.get('course')),flightGate=0,courseGoals=new CourseObjectives(simCourse);
const prepRequested=simRequested&&route.searchParams.get('campaignPrep')==='1';
const lifeRoute=scope.runtime&&route.searchParams.has('life');
const story=lifeRoute?await import('./lifeline-save'):null;
const inField=!!story&&!simRequested;
const prepLoadout=prepRequested?(story?(()=>{
 const saved=story.current();
 return saved?.step==='home'?snapshot(saved.profile):null;
})():readReviewLaunch()):null;
if(prepRequested&&!prepLoadout)throw Error('Campaign preparation snapshot missing; return to Campaign and confirm again.');
const returnView=route.searchParams.get('returnView');
const simulatorReturn=()=>prepLoadout?'./hangar.html?campaignPrep=1&view='+(['operation','hangar','simulator'].includes(returnView??'')?returnView:'operation')+(simCourse==='free'?'':'&course='+simCourse):simReturn(simCourse);
const airliftPractice=()=>simRequested&&session==='playground'&&simCourse==='airlift';
const resultSample=!scope.runtime&&!simRequested&&route.searchParams.get('resultReview')==='1';
const resultUrl=scope.runtime?new URL(location.href):route;
const commsEnabled=!inField&&!simRequested&&(productionCommsProfile().enabled||route.searchParams.get('comms')==='1'&&new URL(location.href).searchParams.get('comms')!=='0');
let comms:import('./live-comms').LiveComms|null=null,commsDucking=false;

const storedSetup=readBattleSetup();let activeDeck:readonly Card[]=prepLoadout?prepLoadout.lineup.map(id=>unitCatalog.find(c=>c.id===id)!):inField?deck.slice(0,2):campaignF0?deck:storedSetup.cards;let enemyDeck:readonly Card[]=campaignF0?airDeck:heavyDeck;let opponentMode=campaignF0?'classic':storedSetup.opponent;
const CURRENT_VERSION=__SKYFRONT_VERSION__,BUILD_ID=CURRENT_VERSION.split('.').slice(1).map((n,i)=>i===0?n:n.padStart(2,'0')).join('').padStart(4,'0');
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<main id="game"><div id="viewport"></div>
<header class="top"><div class="brand"><span class="mark">S</span><div><strong>SKYFRONT</strong><small>FIELD PROTOTYPE / ${BUILD_ID}</small></div></div><div class="status"><span class="dot"></span> <span id="statusMode">PLAYGROUND</span> <span class="muted">•</span> <span id="version">v${CURRENT_VERSION}</span></div><div id="topTools"><button id="startBattle">START BATTLE <span>▶</span></button><button id="overview" aria-label="Toggle tactical map" aria-pressed="false"><span class="hudIcon icon-map" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">⌖</span> <small>MAP</small></button><button id="reset" aria-label="Reset match"><span class="hudIcon icon-reset" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">↻</span> <small>RESET</small></button><button id="lab" aria-label="Battle Lab" aria-expanded="false"><span class="hudIcon icon-lab" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">⚙</span> <span class="legacyLabel">LAB</span></button></div></header>
<div id="practiceHud" class="cl-scope cl-panel"><div class="practicePortrait"><img src="${import.meta.env.BASE_URL}ui/clite/flight.webp" alt=""></div><div class="practiceData"><small class="practiceKicker">VANGUARD / TRAINING</small><strong id="practiceMode">FLIGHT</strong><small id="practiceWeapon">AIR GUN · AUTO</small></div><div class="practiceMetrics"><div class="practiceSpeedBlock"><span><b id="practiceSpeed">0</b> <small>M/S</small></span><div id="practiceSpeedMeter" aria-label="Speed relative to current maximum">${meter(0,'blue',8)}</div></div><div class="practiceMetric"><b id="practiceFps">--</b><small>FPS</small></div><div class="practiceMetric"><b id="practiceTargetCount">0</b><small>TGT</small></div></div><span id="practiceNotice" role="status">Free flight · land to fire</span></div><div class="objective"><small>TRAINING SECTOR 01</small><strong id="objectiveTitle">First contact</strong><span id="objectiveText">Fly east • Land near enemy patrols</span></div>
<div id="frontline"><div id="matchHud" class="cl-scope cl-front">${liveFront(HQ_HP,Math.floor(MATCH_SECONDS/60)+':'+String(MATCH_SECONDS%60).padStart(2,'0'))}</div><span>FRONTLINE</span><div id="postHud" class="cl-scope cl-post-row"></div><small id="dispatchFocusLabel" hidden></small><small id="frontMessage"></small><small id="rivalStatus">RIVAL · LV 1</small></div><button id="minimap" aria-label="Toggle battlefield overview"><canvas id="radar" width="264" height="180"></canvas>${liveMapFrame()}<small>TACTICAL MAP</small></button><div id="battleAlert" role="status" aria-atomic="true" hidden></div><div id="warToast" hidden></div><div id="worldLabels" aria-hidden="true"></div><div id="lockOverlay" aria-hidden="true"></div><section id="heroChoices" role="dialog" aria-labelledby="choiceTitle" aria-modal="true" hidden><div class="choiceHead"><strong id="choiceTitle">CHOOSE AN UPGRADE</strong><span id="padChoiceHelp" class="pad-help" hidden><span>◀ ▶ / LS</span><span class="pad-help-item"><span class="pad-key" data-pad-key="A">A</span><span>OK</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="B">B</span><span>BACK</span></span></span><button id="closeChoices">×</button></div><div id="choiceCards"></div></section>
<div class="telemetry"><small id="mode">FLIGHT MODE</small><div><strong id="speed">0</strong><span> M/S</span></div><div class="meter"><i id="speedbar"></i></div><span>ALT <b id="alt">5.0</b> M · <b id="fps">--</b> FPS</span><div class="hp"><i id="hpbar"></i></div><span>HP <b id="hp">${initialHeroHP}/${initialHeroHP}</b> · KILLS <b id="kills">0</b></span></div>
<div id="armyHud"><section id="heroHud" class="cl-scope" aria-label="Hero level and experience">${liveHero(import.meta.env.BASE_URL+'ui/clite/land.webp')}<button id="upgrade" aria-label="Choose upgrade" disabled><span class="hudIcon icon-level" aria-hidden="true"></span><span class="legacyLabel">UPGRADE · Q</span><span class="pad-key pad-upgrade-key" data-pad-key="X" aria-hidden="true">X</span></button></section><div class="armyHeader cl-scope"><button id="armyDetails" aria-expanded="false" aria-label="Toggle logistics details"><span class="hudIcon icon-cargo" aria-hidden="true"></span><span class="legacyLabel">DETAILS ▴</span></button>${liveEconomy()}<small id="forceCount">FIELD 0 / 36</small></div><div id="padArmyHelp" class="pad-help" aria-hidden="true"><span class="pad-help-item"><span class="pad-key" data-pad-key="Y">Y</span><span>ARMY</span></span><span class="pad-army-open">◀ ▶ / LS</span><span class="pad-army-open"><span class="pad-help-item"><span class="pad-key" data-pad-key="A">A</span><span>TOGGLE</span></span></span><span class="pad-army-open"><span class="pad-help-item"><span class="pad-key" data-pad-key="B">B</span><span>BACK</span></span></span></div><div id="cards" class="cl-scope"></div><div class="logistics"><div><small>01 · FACTORIES</small><div id="production"></div><div class="progress"><i id="buildProgress"></i></div></div><div><small>02 · DEPLOYING</small><div id="readySlots"></div><div class="progress"><i id="loadProgress"></i></div></div><div><small>03 · ON BOARD</small><div id="cargoSlots"></div><div id="loadState"></div></div></div><div id="armyStatus"></div></div><div id="serviceFeedback" hidden></div>
<div id="stick" aria-label="Movement joystick">${liveStickArt()}<div id="knob" class="cl-knob"></div></div>
<div class="actions"><button id="practiceTargets" data-key="T" aria-label="Place training targets"><span class="hudIcon icon-target" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">◎</span><small>TARGETS</small><span class="actionState" id="action-practiceTargetsState"></span></button><button id="practiceSalvo" data-key="RMB / F" aria-label="Hold to lock targets, release to launch missiles" aria-pressed="false"><span class="hudIcon icon-missile" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">✦</span><small>SALVO</small><span id="practiceSalvoBadge" class="mobileBadge"></span><span class="actionState" id="action-practiceSalvoState"></span></button><button id="load" data-key="LMB / C" aria-label="Tap to pick up one unit; hold to sweep">${logisticsArrow('load')}<small>LOAD</small><span class="actionState" id="action-loadState"></span></button><button id="missile" data-key="RMB / F" aria-label="Hold to lock targets, release to launch missiles" aria-pressed="false"><span class="hudIcon icon-missile" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">✦</span><small id="missileLabel">MISSILE</small><span id="missileBadge" class="mobileBadge"></span><span class="actionState" id="action-missileState"></span></button><button id="drop" data-key="E" aria-label="Deploy cargo">${logisticsArrow('drop')}<small>DROP</small><span class="actionState" id="action-dropState"></span></button><button id="transform" data-key="SPACE" aria-label="Land and transform" aria-pressed="false"><span class="hudIcon icon-land" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">⇅</span><small>LAND</small><span class="actionState" id="action-transformState"></span></button><button id="skill" data-key="G" hidden><span id="skillIcon"><span class="hudIcon icon-skill" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">✦</span></span><small id="skillLabel">SKILL</small><span id="skillBadge" class="mobileBadge"></span><span class="actionState" id="action-skillState"></span></button></div>
<div class="hint" id="desktopHint"><span><kbd>WASD</kbd> / <kbd>↑↓←→</kbd> Move</span><span><kbd>Space</kbd> Transform</span><span class="practiceKeys"><kbd>T</kbd> Targets · <kbd>RMB / F</kbd> Hold lock · release salvo</span><span class="battleKeys"><kbd>LMB / C</kbd> Load (hold) · <kbd>E</kbd> Drop · <kbd>RMB / F</kbd> Hold lock · release missile · <kbd>G</kbd> Skill · <kbd>Q</kbd> Upgrade · <kbd>1–5</kbd> Toggle units</span><span><kbd>M</kbd> Map · <kbd>R</kbd> Reset</span></div>
<div id="missionBackdrop" hidden></div><aside id="panel" aria-label="Battle Lab" hidden><div class="panelHead"><div><small>DEVELOPMENT TOOLS · v${CURRENT_VERSION}</small><h2 id="panelTitle">Battle Lab</h2><span id="labMode" class="labMode">PLAYGROUND</span></div><button id="close" aria-label="Close settings">×</button></div><div class="pad-help pad-menu-help" aria-hidden="true"><span>↑ ↓ / LS</span><span class="pad-help-item"><span class="pad-key" data-pad-key="A">A</span><span>SELECT</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="B">B</span><span>BACK</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="START">START</span><span>CLOSE</span></span></div><button id="missionResume" hidden>RESUME BATTLE <span aria-hidden="true">›</span></button><section class="labQuick" aria-label="Quick actions"><h3>Quick actions</h3><div class="labButtons"><button id="labStart">Start battle</button><button id="labReset">Reset scenario</button><button data-lab-playground id="armyLineup">Show all 8 units</button><button id="labTargets" data-lab-playground>Reset training targets</button><button data-lab-playground id="clear">Clear targets</button></div><p id="notice" role="status"></p><a id="returnTitle" href="./hangar.html" style="display:inline-block;margin:5px 10px 5px 0;color:#a6d5ef;font-weight:700">RETURN TO HANGAR ↗</a><div id="missionConfirm" hidden><p>Abandon this battle? Current progress will be lost.</p><button id="missionLeave" type="button">CONFIRM WITHDRAWAL</button><button id="missionStay" type="button">CANCEL</button></div><a href="./workspace.html" data-lab-playground target="_blank" rel="noopener" style="display:inline-block;margin:5px 10px 5px 0;color:#a6d5ef;font-weight:700">ALL WORKSPACES ↗</a><a href="./hud.html" target="_blank" rel="noopener" style="display:inline-block;margin:5px 0;color:#a6d5ef;font-weight:700">C-Lite HUD Studio ↗</a></section><div class="labGroups"><details class="labGroup" id="lab-setup" data-lab-playground><summary><span>Battle setup</span><small>Army presets / scenario</small></summary><div class="labGroupBody"><label class="layoutSetting" id="deckPresetRow">Army deck for next battle <select id="deckPreset"><option value="custom">Custom army deck</option><option value="heavy" selected>Heavy support · HTK / RKT / HEL</option><option value="heavyMixed">Armor column · TNK / HTK</option><option value="rocket">Rocket support · RKT / HEL</option><option value="air">Air support · HEL / AA</option><option value="combined">Dual AA · RKT / AA / HEL</option><option value="classic">Classic · ART</option></select></label><small class="labHelp">Presets update your next battle deck. Choose the rival lineup separately before starting.</small><button id="formationDemo">Start seeded classic skirmish</button><small class="labHelp">Seeds the original five ground roles on all three lanes. The selected production preset remains active.</small></div></details><details class="labGroup" id="lab-combat" data-lab-playground><summary><span>Combat tests</span><small>Targets / weapons</small></summary><div class="labGroupBody"><h4>Add targets</h4><div class="labButtons"><button id="spawn">Add ground target · 7m</button><button id="spawnClose">Add melee target · 2.8m</button><button id="airTarget">Add air target · 8m</button></div><h4>Weapon checks</h4><label id="trajectoryRow">Weapon trajectory <select id="trajectoryKind"><option value="serviceRifle">Service rifle · tracer</option><option value="heavyAutocannon">Heavy autocannon · tracer</option><option value="armorPiercingAutocannon">AP autocannon · fast tracer</option><option value="battleCannon">Battle cannon · shell</option><option value="howitzer">Howitzer · high arc</option><option value="rapidAACannon">AA cannon · short tracer</option><option value="guidedMissile">Missile · guided curve</option><option value="pulseLaser">Pulse laser · beam</option><option value="infantryRocket">Infantry rocket · smoke</option><option value="aircraftCannon">Aircraft cannon · tracer</option><option value="repairEmitter">Repair emitter · energy packet</option></select></label><div class="labButtons"><button id="trajectoryDemo">Preview trajectory</button><button id="salvoDebug">Test missile salvo</button><button id="heroDebug">Grant hero upgrade</button></div><small id="fxStatus">FX: idle</small></div></details><details class="labGroup" id="lab-inspection" data-lab-playground><summary><span>Model & world inspection</span><small>Hero / facilities / buildings</small></summary><div class="labGroupBody"><label class="toggle" id="inspectRow"><input type="checkbox" id="inspectMech"> Inspect hero vehicle</label><label id="inspectAngleRow">Inspection angle <select id="inspectAngle"><option value="three">Three-quarter</option><option value="front">Front</option><option value="side">Side</option><option value="rear">Rear</option><option value="top">Aircraft top</option><option value="belly">Aircraft underside</option><option value="head">Head detail</option></select></label><label id="facilityViewRow" class="layoutSetting">Inspect battlefield location <select id="facilityView"><option value="">Follow pilot</option><option value="hq">Blue HQ</option><option value="enemy">Orange HQ</option><option value="a">A · Barracks</option><option value="b">B · Motor pool</option><option value="c">C · Arsenal</option><option value="r">Field repair</option><option value="forest">South woodland</option><option value="north">West · residential district</option><option value="eastcity">East · industrial district</option><option value="ruins">District damage stages</option><option value="river">Riverbank</option></select></label><small class="labHelp">Vehicle and location inspection are mutually exclusive. Select Follow pilot to exit location inspection.</small><div class="labButtons"><button id="cityStrike">Damage nearest district</button><button id="cityRestore">Restore buildings</button></div><small id="cityStatus">Structures destroyed: 0</small></div></details><details class="labGroup" id="lab-settings"><summary><span>Game settings</span><small>Audio / display / update</small></summary><div class="labGroupBody"><h4>Sound</h4><label class="toggle"><input type="checkbox" id="soundEnabled" checked> Battle sound</label><label class="setting"><span>Sound volume</span><input id="soundVolume" aria-label="Sound volume" type="range" min="0" max="100" value="85"></label><button id="soundTest">Test / unlock audio</button><small id="soundStatus" role="status">Tap to enable audio</small><h4>Display</h4><label class="layoutSetting">Battle camera <select id="cameraStyle"><option value="perspective">Weak perspective · 50°</option><option value="ortho">Classic orthographic</option></select></label><label class="layoutSetting">Interface <select id="layoutMode"><option value="auto">Auto (input detection)</option><option value="desktop">PC / keyboard &amp; mouse</option><option value="touch">Mobile / touch</option></select><small id="layoutDetected"></small><h4>Controller</h4><small id="padStatus" role="status">Press and release a controller button</small><a href="./gamepad-test.html" target="_blank" rel="noopener" style="color:#a6d5ef">Controller diagnostics ↗</a></label><label class="toggle" id="compactRow"><input type="checkbox" id="compactHud" checked> Compact mobile HUD</label><button id="fullscreen">Fullscreen / landscape</button><small id="fullscreenStatus" role="status"></small><label class="toggle"><input type="checkbox" id="autoImmersive" checked> Auto fullscreen on mobile battle start</label><small id="installHelp">iPhone: Safari → Page Menu → Hide Toolbar (if available) is recommended for the largest play area. Home Screen Web App remains optional. The game rotates itself even with system rotation lock on.</small><h4>Version</h4><button id="checkUpdates">Check for updates</button><small id="updateStatus" role="status">Current version · v${CURRENT_VERSION}</small></div></details><details class="labGroup" id="lab-overlays"><summary><span>Debug overlays</span><small>Health / grid / ranges</small></summary><div class="labGroupBody"><label class="toggle"><input type="checkbox" id="allUnitHealth"> Show all unit health bars</label><label class="toggle"><input type="checkbox" id="grid"> Show field grid</label><label class="toggle"><input type="checkbox" id="showRanges"> Show facility ranges (debug)</label><small class="labHelp">Visual aids only. These do not change combat rules.</small></div></details><details class="labGroup" id="lab-tuning" data-lab-playground><summary><span>Live tuning</span><small>Flight / combat parameters</small></summary><div class="labGroupBody"><small class="labHelp">Playground only. Starting a normal battle restores the baseline values.</small><div id="settings"></div><div class="labButtons"><button id="restore">Reset parameters</button><button id="export">Export parameters</button></div></div></details><details class="labGroup" id="lab-legacy" data-lab-playground><summary><span>Archive & experiments</span><small>Audio variants / FX stress test</small></summary><div class="labGroupBody"><h4>Audio audition</h4><label class="layoutSetting">Audition battle sounds <select id="soundKind"><option value="bullet">Service rifle</option><option value="heavyAutocannon">Heavy autocannon</option><option value="armorPiercingAutocannon">AP autocannon</option><option value="shell">Battle cannon</option><option value="pulseLaser">Pulse laser (audio only)</option><option value="artillery">Artillery</option><option value="explosion">Explosion</option><option value="impact">Impact</option><option value="missile">Missile</option><option value="transform">Transformation</option><option value="land">Landing</option><option value="slash">Energy blade swing</option><option value="saber">Energy blade contact</option><option value="missileScan">Cockpit scan</option><option value="missileLock">Cockpit lock</option><option value="missileFull">Cockpit full lock</option><option value="mechStep">Mech footstep · soil</option><option value="mechStepHard">Mech footstep · road</option><option value="flight">Jet engine · cruise</option></select></label><button id="soundPreview">Play selected sound</button><label class="layoutSetting">Transformation sound <select id="transformSlot"><option value="enhanced" selected>Enhanced · approved baseline</option><option value="original">Original · v0.2.0</option><option value="legacy">v0.2.1 · four synthesized cues</option><option value="A">A · Heavy resonant mechanism</option><option value="B">B · Resonant electronic mechanism</option><option value="C">C · Compact bright mechanism</option><option value="D">D · Mechanical motion (reference study)</option><option value="E">E · Mechanical motion (longer decay)</option><option value="F">F · Clean mechanical articulation</option><option value="G">G · Heavy armor articulation</option><option value="H">H · Chassis resonance (compact)</option><option value="I">I · Chassis resonance (long decay)</option><option value="J">J · Cascaded chassis resonance (full study)</option><option value="K">K · Coupled mechanical motion (new study)</option></select></label><small class="labHelp">Enhanced is the approved transformation baseline. Original and A–K are retained for comparison.</small><button id="transformPreview">Preview transformation</button><details class="bladeLab"><summary>Beam saber · A/B/C sound lab</summary><label class="layoutSetting">Active sound set <select id="bladeSlot"><option value="baseline">Original · v0.1.78</option><option value="A">A · Electric edge (v0.1.81)</option><option value="B" selected>B · Resonant slash</option><option value="C">C · Compact resonant slash</option></select></label><small id="bladeStatus" role="status">B · built-in original synthesis. Local candidates are not uploaded.</small><label class="layoutSetting">Swing audio (WAV / MP3 / OGG)<input id="bladeSwing" type="file" accept="audio/*,.wav,.mp3,.ogg,.m4a"></label><label class="layoutSetting">Contact audio<input id="bladeContact" type="file" accept="audio/*,.wav,.mp3,.ogg,.m4a"></label><button id="bladePreviewSwing">▶ Test swing</button><button id="bladePreviewContact">▶ Test contact</button><button id="bladeClear">Reset selected set to built-in</button><small>A/B/C are built-in original sounds; optional local files override individual cues. Selected set is used in live combat. Files stay in memory until reload.</small></details><small><a href="https://github.com/mastercook777/skyfront/blob/main/docs/audio-credits.md" target="_blank" rel="noopener">Audio credits / licenses</a></small><h4>Visual experiments</h4><button id="firepowerDemo">Run firepower FX stress test</button></div></details></div></aside>
<section id="deckDialog" role="dialog" aria-modal="true" aria-labelledby="deckTitle" hidden><div class="deckShell"><header class="deckHead"><div><small>SKYFRONT / ${battleFrame==='bastion'?'BASTION':rivalFrame==='bastion'?'VS BASTION':'MISSION CONFIG'}</small><h2 id="deckTitle">Army Deck <span id="deckCount">5 / 5</span></h2></div><button id="deckCancel" aria-label="Close army deck">×</button></header><div class="deckSelection"><div class="deckSelectionHead"><strong>YOUR LINEUP</strong><small>Tap a slot to remove</small></div><div id="deckSlots"></div></div><div id="deckBody" tabindex="0"><div class="deckCatalogHead"><strong>AVAILABLE UNITS</strong><small>Choose 5 · automatic production</small></div><div id="deckChoices"></div><div class="deckOptions"><label>Quick preset <select id="deckQuick"><option value="">Choose preset</option></select></label><label>Rival army <select id="opponentDeck"><option value="varied">Varied AI</option><option value="mirror">Mirror my deck</option></select></label></div><p id="deckWarning" role="status"></p></div><footer class="deckFoot"><span id="deckCost"></span><button id="deckLaunch">DEPLOY · START BATTLE</button></footer></div></section><div id="respawnHud" hidden></div><section id="matchEnd" role="dialog" aria-modal="true" aria-labelledby="matchResult" hidden><div class="resultCard"><div class="resultHeader"><small>MATCH COMPLETE · v${CURRENT_VERSION}</small><h2 id="matchResult"></h2><p id="matchSummary"></p><button id="resultUpdate" hidden>Update &amp; restart</button></div><div class="resultBody" tabindex="0" aria-label="Match statistics and builds"><div id="matchOverview"></div><div id="matchDecks"></div><details id="resultDetails"><summary>Detailed tactical report</summary><div id="matchStats"></div><div id="matchBuild"></div><div id="battleReport"></div><button id="exportBattleReport" type="button">EXPORT REPORT · JSON</button></details></div><div class="resultShare"><button id="copyBattleReport" type="button"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="12" height="13" rx="1"/><path d="M16 8V3H4V16H8"/></svg><span id="copyReportLabel">COPY BATTLE REPORT</span></button><span id="copyReportStatus" role="status" aria-live="polite"></span></div><div id="copyReportFallback" hidden><label for="copyReportText">Select all and copy the report</label><textarea id="copyReportText" readonly rows="3" spellcheck="false"></textarea><button id="closeReportFallback" type="button">CLOSE</button></div><div class="resultActions"><button id="replay">REMATCH</button><button id="changeDeck">CHANGE DECK</button><button id="returnPractice">PLAYGROUND</button></div></div></section><div id="error" hidden role="alert"></div></main><div id="updateNotice" hidden role="dialog" aria-modal="true" aria-labelledby="updateHeading"><section class="updateCard"><small>SKYFRONT · SOFTWARE UPDATE</small><h2 id="updateHeading">New update available</h2><p id="updateMessage"></p><div class="updateActions"><button id="updateLater">Later</button><button id="updateNow">Update &amp; restart</button></div></section></div>`;
const el=<E extends HTMLElement=HTMLElement>(id:string)=>(id==='app'?app:app.querySelector('#'+id))! as E;
let renderer:T.WebGLRenderer;
try{
 const canvas=await sceneCanvas(scope,'battle','high-performance');
 if(!canvas||!scope.active)return;
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
}
catch(e){el('error').hidden=false;el('error').textContent='WebGL could not start. Try another browser or enable hardware acceleration.';throw e;}
scope.own(()=>{renderer.dispose();renderer.forceContextLoss();});
renderer.setPixelRatio(battleRenderRatio(window.devicePixelRatio,matchMedia('(pointer:coarse)').matches));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
el('viewport').appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','3D battlefield');renderer.domElement.tabIndex=-1;
function focusBattlefield(){if(el('game').dataset.layout==='desktop')renderer.domElement.focus({preventScroll:true});}
const scene=new T.Scene();configureBattleLighting(scene);let entryScenery:T.Group|null=null;let entryWake:LiveEntryWake|null=null;let entryWarm=false;let entryQuality=false;let entryShadowAuto=true;let entryFrames:number[]=[];let entryCpu:number[]=[];let entryLast=0;let entryCalls:number[]=[];let entryTriangles:number[]=[];let entryHandoffSize='';
const groundPixels=scope.departureLink?.ground;
if(scope.departureLink){el('game').dataset.terrainSource=groundPixels?'worker':'local';scope.departureLink.ground=undefined;}
const oldWorld=new Set(scene.children);
const life=inField?new (await import('./lifeline-field')).LifelineField(scope,scene,el('game'),route,story?.valleyReview?await import('./lifeline-valley'):undefined):null;
const animateWorld=life?.animate??world(scene,true,groundPixels);
const vegetation=life?null:new BattlefieldVegetation(scene);
const city=life?null:new CivilianDistrict(scene,undefined,true);
const terrainArt=new T.Group();terrainArt.name='real-world-art';if(simRequested){terrainArt.add(...scene.children.filter(o=>!oldWorld.has(o)));scene.add(terrainArt);}
const battleBoundary=new BattleBoundary(scene);configureSurfaceSampling(scene,renderer.capabilities.getMaxAnisotropy());
const simulator=simRequested?new SimulatorArena(scene):null;if(simulator){renderer.localClippingEnabled=true;scope.own(()=>simulator.dispose());}
let simBuilding=false,simBuildTime=0,simBuildLast=0,simBuildPhase='',simBuildStarted=false;
const plane=(mechVisual?.aircraft??aircraft)();scene.add(plane);
const mech=(mechVisual?.create??createMech)();scene.add(mech.root);mech.root.visible=false;
mechVisual?.matchForms?.(plane,mech);
el('game').dataset.vanguardModel=String(mech.root.userData.vanguardModel??plane.userData.airframeStyle??'legacy');
el('game').dataset.airframe=String(plane.userData.airframeStyle??'legacy');
const transformation=new TransformationRig(plane,mech,scene);
mechVisual?.packForm?.(transformation);
 // Chassis binding shared by formal matches and the opt-in model Lab.
 const playable=mechVisual.createPlayable?.();if(playable)scene.add(playable.root);
 el('game').dataset.playerFrame=battleFrame;el('game').dataset.playerBaseHp=String(initialHeroHP);
 if(battleFrame==='bastion'){const portrait=el('heroHud').querySelector<HTMLElement>('.cl-portrait')!;portrait.replaceChildren();
  portrait.style.backgroundImage='url("'+new URL(import.meta.env.BASE_URL+'comms/vf02/helmet.png',document.baseURI).href+'")';
  portrait.style.imageRendering='auto';portrait.style.backgroundSize='157%';portrait.style.backgroundPosition='center 42%';
  portrait.classList.add('bastionIdentity');portrait.setAttribute('aria-label','BASTION');const keys=el('desktopHint').querySelector<HTMLElement>('.battleKeys')!;keys.innerHTML='<kbd>LMB / C</kbd> Load (hold) · <kbd>E</kbd> Drop · <kbd>RMB / F</kbd> Hold aim · release Full Salvo · <kbd>G</kbd> Skill · <kbd>Q</kbd> Upgrade · <kbd>1–5</kbd> Toggle units';}
 const cargoMount=playable?new T.Group():plane;if(playable){cargoMount.name='bastion-cargo-mount';cargoMount.position.y=3.32;playable.root.add(cargoMount);}
 const showForm=(f:number,alive=true)=>{if(!playable){transformation.update(f,alive);return;}plane.visible=mech.root.visible=transformation.root.visible=false;playable.root.visible=alive;};
 const bastionMotion=playable?new BastionMotion():null;
 let labSpin=0,labRotorSpeed=0,labAim=0;
 let lastAimMove:Vec|undefined,lastBackstep=0;
 const lastMark=new T.Vector3();let hasMark=false;
 let demoTime=0;
 const syncPlayable=(f:number,phase:number,stride:number,aim:number|null,frame?:PlayableFrame)=>{if(!playable)return;const eased=f*f*(3-2*f);cargoMount.position.y=3.32*(1-eased);cargoMount.visible=f<.05;playable.root.position.set(plane.position.x,plane.position.y-3.32*(1-eased),plane.position.z);playable.root.rotation.set(plane.rotation.x,mech.root.rotation.y,plane.rotation.z,'YXZ');playable.update(f,phase,stride,aim,frame);};
 const playableMuzzle=(secondary=false)=>playable?.muzzles[secondary?1:0].getWorldPosition(new T.Vector3())??rifleMuzzle(mech,secondary);
// Touchstart/pointerdown alone do not reliably grant WebKit activation.
const unlockSound=(event:Event)=>{if(event.isTrusted)void battleAudio.unlock();};
for(const event of ['touchend','pointerup','click','keydown'])scope.events(window).addEventListener(event,unlockSound,{capture:true,passive:true});
scope.events(window).addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')unlockSound(e);},{capture:true,passive:true});
 scope.events(document).addEventListener('visibilitychange',()=>{if(document.hidden)battleAudio.stopPreview();});
 const report=new BattleReport();const combat=new Combat(scene,report,battleFrame);if(playable){combat.rangedOnly=true;combat.heroGatling=true;combat.heroAirMuzzles=()=>playable.muzzles.map(o=>o.getWorldPosition(new T.Vector3()));}combat.reset();combat.fx.onGroundDisturbance=(x,z,r,f)=>{if(!simulator?.root.visible)vegetation?.disturb(x,z,r,f);};combat.fx.onStructureImpact=(p,damage,radius)=>city?.impact(p.x,p.z,damage,radius,(point,large)=>combat.fx.burst(point,large));
const army=new Army(scene,cargoMount,report);
const blueRings=squadRings(scene,false),orangeRings=squadRings(scene,true);
scope.own(()=>{blueRings.dispose();orangeRings.dispose();});
const updateSquad=squadHud(el('cargoCount'),el<HTMLButtonElement>('drop'),el('loadState'));
// Isolated, preloaded practice links. Never seed a regular match or save a deck.
const squadDemo=!scope.runtime&&!simRequested?route.searchParams.get('squadReview'):null;
const squadDuel=squadDemo==='duel';
const demoCargo=squadDuel?[deck[1],deck[1],deck[4]]:squadDemo==='four'?[deck[0],deck[3],deck[1],deck[1]]:
 squadDemo==='armor'?[deck[1],deck[1],deck[4]]:
 squadDemo==='assault'?[deck[0],deck[0],deck[1]]:
 squadDemo==='fire'?[deck[2],deck[3],deck[1]]:
 squadDemo==='combined'?[deck[1],deck[3],deck[4]]:null;
const hero=new Hero(campaignF0?()=>f0Rng():Math.random,heroDeckForFrame(battleFrame));const match=new Match();const awareness=new Awareness();let radarClock=0,warTtl=0,phaseName='OPENING',lastOrangeHp=HQ_HP,lastBlueHp=HQ_HP,assaultShown=false;const rival=new Rival(scene,report,rivalFrame);combat.rival=rival;el('game').dataset.rivalFrame=rivalFrame;el('game').dataset.rivalBaseHp=String(rival.maxHp);
const oldTerritory=new Set(scene.children);const territory=new Territory(scene,life?'TRANSIT HUB':undefined);const territoryArt=new T.Group();territoryArt.name='real-facility-art';if(simRequested){territoryArt.add(...scene.children.filter(o=>!oldTerritory.has(o)));scene.add(territoryArt);}
const labels=[{id:'depotLabel',x:-HQ_X,y:5.3,z:0},...territory.posts.map(p=>({id:'postLabel'+p.name,x:POST_X,y:5.2,z:p.z})),...territory.repairs.sites.map(p=>({id:'repairLabel'+p.id,x:p.x,y:3.1,z:p.z+Math.sign(p.z)*3.1}))];
el('worldLabels').innerHTML=labels.map(l=>'<div class="worldLabel" id="'+l.id+'"></div>').join('')+'<div id="playerHealth" hidden></div><div id="rivalHealth" hidden></div>';const playerHealth=createHeroHealth(el('playerHealth'),false,battleFrame==='bastion'?'Bastion':'Vanguard'),rivalHealth=createHeroHealth(el('rivalHealth'),true,rivalFrame==='bastion'?'Bastion':'Rival');
el('postHud').innerHTML=slashes()+territory.posts.map(p=>'<div id="hudPost'+p.name+'" class="postChip">'+livePost(p.name)+'<span>NEUTRAL</span><em>'+p.title+'</em></div>').join('')+slashes();
function renderDispatchFocus(){
 const plan=army.tactics.plan;
 for(const p of territory.posts){const chip=el('hudPost'+p.name);chip.dataset.focus=String(plan?.lane===p.z);}
 const label=el('dispatchFocusLabel');label.hidden=!plan;
 if(plan){const name=territory.posts.find(p=>p.z===plan.lane)?.name;label.textContent=(plan.reason==='airlift'?'AIRLIFT SUPPORT':plan.reason==='relief'?'RELIEF':plan.reason==='counterattack'?'COUNTERATTACK':'ADVANCE')+' · '+name;}
}
const tetherGeo=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,5,0)]);const tether=new T.Line(tetherGeo,new T.LineBasicMaterial({color:0xc8f7e9,transparent:true,opacity:.6}));scene.add(tether);
const marker=new T.Mesh(new T.RingGeometry(2.55,2.67,48),new T.MeshBasicMaterial({color:0x9fe9ff,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));marker.rotation.x=-Math.PI/2;scene.add(marker);
const grid=new T.GridHelper(100,25,0xd0e5cc,0x9bb9a2);grid.position.y=.13;grid.visible=false;scene.add(grid);
const orthoCamera=new T.OrthographicCamera(-20,20,15,-15,.1,360),perspectiveCamera=new T.PerspectiveCamera(22,1,.1,360);let camera:T.Camera=orthoCamera;let weakPerspective=true;el<HTMLSelectElement>('cameraStyle').onchange=e=>{weakPerspective=(e.target as HTMLSelectElement).value==='perspective';};
const productionMotion=mechVisual.createGroundMotion?.();
const retreat=mechVisual.createRetreat?.();
const battleDefaults:Config={...defaults,mechSpeed:productionMotion?defaults.mechSpeed:8};
const labDefaults:Config={...battleDefaults,mechSpeed:mechVisual.trial?8:battleDefaults.mechSpeed};
const config:Config={...labDefaults};let session:SessionMode='playground',pilot=start(),map=false,acc=0;let practiceSalvoCount=0,inspectMech=false;let bastionBattleView=!!playable&&(route.searchParams.get('camera')==='battle'||route.searchParams.get('battle')==='1');let inspectAngle='three',facilityView='';const facilityTargets:Record<string,Vec>={hq:{x:-HQ_X,z:0},enemy:{x:HQ_X,z:0},a:{x:0,z:-28},b:{x:0,z:0},c:{x:0,z:28},r:{x:0,z:14},forest:{x:-30,z:25},north:{x:-31,z:-23},eastcity:{x:31,z:-23},ruins:{x:-31,z:-23},river:{x:-12,z:12}};let camX=pilot.x,camZ=pilot.z;const presentation=new PilotPresentation(pilot);
const padInput=new PadInput(),padMove:Vec={x:0,z:0};let padArmy=false;const keys=new Set<string>(),joystick:Vec={x:0,z:0};let ground=false,form=0,half=23,walk=0,groundVisualSpeed=0;
const downReview=!scope.runtime&&!simRequested&&route.searchParams.get('downReview')==='1';
const playerCrash=new HeroCrash(scene,combat.fx),rivalCrash=new HeroCrash(scene,combat.fx);
scope.own(()=>{playerCrash.dispose();rivalCrash.dispose();});
function presentHeroLoss(side:'player'|'rival'){
 if(side==='rival'){
  rivalCrash.start([rival.root],rival.root.position,rival.heading,rival.form,rivalFrame==='bastion',0,rival.bastion?.rig??rival.mech??undefined);
  rival.root.visible=false;
 }else{
  const roots=playable?[playable.root]:[plane,mech.root,transformation.root];
  playerCrash.start(roots,plane.position,pilot.heading,form,battleFrame==='bastion',Math.hypot(pilot.vx,pilot.vz),playable??mech);
 }
}
const respawn=el('respawnHud');
respawn.dataset.frame=battleFrame;respawn.setAttribute('role','timer');
respawn.innerHTML='<span>REDEPLOY</span><strong><b></b><small>s</small></strong><i></i>';
respawn.style.setProperty('--frame-icon','url("'+new URL(import.meta.env.BASE_URL+'ui/clite/land.webp',document.baseURI).href+'")');
el('heroHud').querySelector('.cl-live-hero')!.append(respawn);
const seconds=respawn.querySelector('b')!;
let reviewDelay=0,reviewClose=false;
function actionPadBadge(b:HTMLElement,key:string){let n=b.querySelector<HTMLElement>('.pad-action-key');if(!n){n=document.createElement('span');n.className='pad-key pad-action-key';n.setAttribute('aria-hidden','true');b.append(n);}n.dataset.padKey=key;n.textContent=key;}
function renderTransformIcon(){const b=el('transform');b.innerHTML=ground?'<span class="hudIcon icon-flight" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">⇅</span><small>TAKE OFF</small><span class="actionState" id="action-transformState"></span>':'<span class="hudIcon icon-land" aria-hidden="true"></span><span class="legacyGlyph" aria-hidden="true">⇅</span><small>LAND</small><span class="actionState" id="action-transformState"></span>';b.setAttribute('aria-label',ground?'Take off and transform':'Land and transform');actionPadBadge(b,padLabels.transform);}
function transform(){if(fullSalvo?.active)return;if(simBuilding||!el('deckDialog').hidden||match.outcome!=='playing'||combat.hp<=0||form>.025&&form<.975)return;if(!ground&&!walkable(pilot.x,pilot.z)){army.message='Cannot land here · move to open ground.';return;}if(fullSalvo){cancelSpecial();fullSalvo.reset();if(sector)sector.visible=false;}ground=!ground;el('transform').setAttribute('aria-pressed',String(ground));renderTransformIcon();}
function frustumTarget(){if(life?.valley&&map)return Math.max(98,155/Math.max(.5,el('viewport').clientWidth/el('viewport').clientHeight));if(life&&!map)return Math.min(life.half-6*form,64/Math.max(1,el('viewport').clientWidth/Math.max(1,el('viewport').clientHeight)));if(campaignF0&&session==='match'&&!map)return Math.min(f0Camera(f0View,form).half,(FIELD_X-2)/Math.max(.5,el('viewport').clientWidth/Math.max(1,el('viewport').clientHeight)));if(downReview&&reviewClose&&!map)return 10.3;if(session==='playground'&&facilityView&&!map)return 12;if(session==='playground'&&inspectMech&&!map)return !ground?aircraftInspectionHalf(plane,el('viewport').clientWidth/Math.max(1,el('viewport').clientHeight)):inspectAngle==='head'?1.15:inspectAngle==='three'?5.2:3.45;const aspect=el('viewport').clientWidth/Math.max(1,el('viewport').clientHeight);return map?Math.max(FIELD_Z*.81+5,(FIELD_X+3)/Math.max(.5,aspect)):Math.min(trainingCameraHalf(form,session==='playground'&&!simRequested&&!bastionBattleView)/config.zoom,(FIELD_X-2)/Math.max(.5,aspect));}
const viewportSize=new T.Vector2();
let entryResizePending=false,entryResizeCount=0;
function resize(){const w=el('viewport').clientWidth,h=el('viewport').clientHeight;if(!w||!h)return;renderer.getSize(viewportSize);if(viewportSize.x!==w||viewportSize.y!==h){if(entryQuality){entryResizePending=true;entryResizeCount++;game.dataset.sortieResizeDeferred=String(entryResizeCount);return;}renderer.setSize(w,h,false);}updateCameraFrustum(w/h);}
function updateCameraFrustum(aspect=el('viewport').clientWidth/Math.max(1,el('viewport').clientHeight),near=.1){perspectiveCamera.near=near;orthoCamera.left=-half*aspect;orthoCamera.right=half*aspect;orthoCamera.top=half;orthoCamera.bottom=-half;orthoCamera.updateProjectionMatrix();perspectiveCamera.aspect=aspect;perspectiveCamera.updateProjectionMatrix();}
let virtualLandscape=false;

type PickupSource='key'|'button'|'mouse'|'pad';
let pickupHeld=false,pickupDelay=0,pickupPointer:number|null=null,pickupSource:PickupSource|null=null;
const stopPickup=(source?:PickupSource)=>{if(source&&source!==pickupSource)return;pickupHeld=false;pickupDelay=0;pickupPointer=null;pickupSource=null;};
function pickupOne(){if(simBuilding||session!=='match'&&!airliftPractice()||match.outcome!=='playing'||combat.hp<=0)return false;if(life&&!life.canLoad(pilot))return false;const loaded=army.pickup(pilot.x,pilot.z,!ground&&form<.05,territory);if(loaded){life?.director.pickup();battleAudio.play('deploy',pilot,.45);if(f0Probe&&army.cargo.some(c=>c.id==='infantry'))f0Probe.mark('field-pickup',match.elapsed);if(airliftPractice()&&army.cargo.some(c=>c.id==='infantry')&&inLoadZone(pilot))courseEvent('load');}return loaded;}
function beginPickup(source:PickupSource){if(!el('deckDialog').hidden||pickupHeld||simBuilding||session!=='match'&&!airliftPractice()||match.outcome!=='playing'||combat.hp<=0||ground||form>=.05||army.cargo.length>=army.capacity)return false;pickupSource=source;pickupHeld=true;pickupDelay=.24;pickupOne();return true;}
type MissileTarget=(typeof combat.enemies)[number]|Rival;
function missileCandidates():MissileTarget[]{return [...combat.enemies,...(session==='match'&&rival.hp>0?[rival]:[])].filter(e=>e.hp>0&&Math.hypot(e.root.position.x-pilot.x,e.root.position.z-pilot.z)<LOCK_RANGE).sort((a,b)=>Math.hypot(a.root.position.x-pilot.x,a.root.position.z-pilot.z)-Math.hypot(b.root.position.x-pilot.x,b.root.position.z-pilot.z));}
function specialReady(){return (!playable||ground&&form>.985&&!fullSalvo?.active)&&!simBuilding&&match.outcome==='playing'&&combat.hp>0&&el('deckDialog').hidden&&el('panel').hidden&&el('heroChoices').hidden&&el('updateNotice').hidden&&!document.hidden&&(session==='playground'&&!prepLoadout||hero.missileCooldown<=0);}
const lockWeapon=new LockOnWeapon<MissileTarget>({ready:specialReady,candidates:missileCandidates,capacity:()=>hero.missileProfile.targets,fire:targets=>{
 const origin=()=>new T.Vector3(pilot.x,Math.max(groundY(pilot.x,pilot.z)+2,T.MathUtils.lerp(cityFlightHeight(pilot.x,pilot.z,config.altitude),groundY(pilot.x,pilot.z),form)),pilot.z);
 combat.salvo(origin(),pilot.heading,targets,origin,hero.missileProfile,form<.025?aircraftMissileOffset:undefined);
 if(session==='playground'){if(simRequested&&simCourse==='weapons'&&targets.length>=3)courseEvent('salvo3');practiceSalvoCount++;if(prepLoadout)hero.missileCooldown=hero.missileInterval;el('practiceNotice').textContent='MISSILE SALVO #'+practiceSalvoCount+' · '+targets.length+' LOCKS';}else{hero.missileCooldown=hero.missileInterval;}
},cue:kind=>{battleAudio.play(kind==='scan'?'missileScan':kind==='full'?'missileFull':'missileLock',pilot);},empty:()=>{if(session==='playground')el('practiceNotice').textContent='No lock · hold SALVO near targets';else army.message='No missile lock · hold to acquire.';}});
const fullSalvo=playable?new FullSalvoWeapon(specialReady,kind=>{battleAudio.play(kind==='prepare'?'missileScan':'missileFull',pilot);if(kind==='prepare'){fullSalvo!.aim(pilot.heading);salvoMouse=null;}if(kind==='release'){combat.beginBastionSalvo();pilot.vx=pilot.vz=0;pilot.heading=fullSalvo!.heading;presentation.reset(pilot);practiceSalvoCount++;if(session==='match')hero.missileCooldown=hero.bastionSalvoInterval;else el('practiceNotice').textContent='FULL SALVO #'+practiceSalvoCount+' · FIRE ALL';}},()=>hero.bastionAimScale):null;
let salvoMouse:{x:number;y:number}|null=null, salvoSource='',salvoDrag:{id:number;x:number;y:number}|null=null,salvoBackstep=0;
let aimGuide:HTMLElement|null=null;
function updateSalvoDrag(e:PointerEvent){
 if(!fullSalvo?.preparing||!salvoDrag||salvoDrag.id!==e.pointerId)return;
 const d=logicalDelta(e.clientX-salvoDrag.x,e.clientY-salvoDrag.y,virtualLandscape);
 fullSalvo.aim(salvoDragHeading(d.x,d.y,fullSalvo.heading));
 if(aimGuide){const n=Math.max(1,Math.hypot(d.x,d.y)/34);aimGuide.style.setProperty('--aim-x',d.x/n+'px');aimGuide.style.setProperty('--aim-y',d.y/n+'px');}
}
function endSalvoDrag(){salvoDrag=null;if(aimGuide){aimGuide.hidden=true;aimGuide.style.setProperty('--aim-x','0px');aimGuide.style.setProperty('--aim-y','0px');}}
const salvoRay=new T.Raycaster(),salvoPlane=new T.Plane(new T.Vector3(0,1,0),0);
const sector=playable?new T.Group():null;
let salvoHud:HTMLElement|null=null;
let updateSectorAnimation:(now:number,firing:boolean,charge:number)=>void=()=>{};
if(sector){
 const controls=mountFireControl(scene,sector,el('game'));
 salvoHud=controls.salvoHud;updateSectorAnimation=controls.updateSectorAnimation;
 scope.own(controls.dispose);
 const cameraSwitch=document.createElement('button');cameraSwitch.id='bastionBattleCamera';cameraSwitch.type='button';
 const updateCameraSwitch=()=>{cameraSwitch.textContent=bastionBattleView?'CAMERA · BATTLE / 实战':'CAMERA · LAB / 近景';cameraSwitch.setAttribute('aria-pressed',String(bastionBattleView));el('game').dataset.bastionCamera=bastionBattleView?'battle':'lab';};
 updateCameraSwitch();cameraSwitch.onclick=()=>{
  bastionBattleView=!bastionBattleView;inspectMech=false;facilityView='';map=false;
  el<HTMLInputElement>('inspectMech').checked=false;el<HTMLSelectElement>('facilityView').value='';el('overview').setAttribute('aria-pressed','false');
  if(bastionBattleView){weakPerspective=true;el<HTMLSelectElement>('cameraStyle').value='perspective';config.zoom=1;renderSettings();}
  updateCameraSwitch();setPanel(false);
 };
 if(!scope.runtime)el('labStart').insertAdjacentElement('afterend',cameraSwitch);
 const skill=el('practiceSalvo');
 for(const id of ['practiceSalvo','missile'])el(id).setAttribute('aria-label','Hold and drag to aim Full Salvo; release to fire (mech only)');
 aimGuide=document.createElement('span');aimGuide.className='salvoAimGuide';aimGuide.hidden=true;aimGuide.setAttribute('aria-hidden','true');aimGuide.innerHTML='<i></i>';skill.append(aimGuide);
 scope.events(window).addEventListener('mousemove',e=>{if(fullSalvo?.preparing&&salvoSource==='mouse'&&(e.buttons&2))salvoMouse={x:e.clientX,y:e.clientY};});
}
const specialInput=new SpecialWeaponInput(fullSalvo??lockWeapon),lockDisplay=new LockDisplay<MissileTarget>(el('lockOverlay'),scene,LOCK_RANGE,hero.missileProfile.targets+1);
scope.own(()=>lockDisplay.dispose());
let displayLost=false;
scope.events(renderer.domElement).addEventListener('webglcontextlost',event=>{
 event.preventDefault();displayLost=true;life?.radio?.pause(true,'display');clearInput();
 el('error').textContent='Restoring 3D display…';el('error').hidden=false;
});
scope.events(renderer.domElement).addEventListener('webglcontextrestored',()=>{
 displayLost=false;life?.radio?.pause(false,'display');last=performance.now();el('error').hidden=true;clearInput();
 renderer.shadowMap.needsUpdate=true;lockDisplay.prewarm(renderer);
});
function setActionState(id:string,state:ActionState,progress:number,message:string){
 const b=el(id),v=String(Math.round(Math.max(0,Math.min(1,progress))*100))+'%';
 if(b.dataset.state!==state)b.dataset.state=state;
 if(b.style.getPropertyValue('--cooldown')!==v)b.style.setProperty('--cooldown',v);
 const label=el('action-'+id+'State');if(label.textContent!==message)label.textContent=message;
}
function renderSpecial(){
 if(fullSalvo){
  const id=session==='playground'?'practiceSalvo':'missile',b=el<HTMLButtonElement>(id),busy=fullSalvo.preparing||fullSalvo.active,ready=ground&&form>.985&&combat.hp>0,cd=session==='match'?hero.missileCooldown:0;
  const progress=fullSalvo.active?1-fullSalvo.elapsed/FULL_SALVO_SECONDS:fullSalvo.preparing?fullSalvo.charge:cd>0?Math.min(1,cd/hero.bastionSalvoInterval):0;
  setActionState(id,!ready?'blocked':busy?'active':cd>0?'cooling':'ready',progress,!ready?'MECH ONLY':fullSalvo.active?'FIRING':fullSalvo.preparing?'ARMING':cd>0?'RELOADING':'READY');
  b.querySelector('small')!.textContent='FULL SALVO';b.setAttribute('aria-pressed',String(busy));b.dataset.lockState=busy?'full':'idle';b.dataset.lockCount='0';
  b.disabled=!ready||(!busy&&cd>0);if(aimGuide&&aimGuide.parentElement!==b)b.append(aimGuide);
  el(id==='missile'?'missileBadge':'practiceSalvoBadge').textContent=fullSalvo.active?(FULL_SALVO_SECONDS-fullSalvo.elapsed).toFixed(1)+'s':cd>0?cd.toFixed(1)+'s':'';
  if(salvoHud){
   renderFireControl(salvoHud,fullSalvo,busy,progress,salvoSource,salvoDrag);
  }
  return;
 }
 const s=lockWeapon.state;for(const id of ['practiceSalvo','missile']){const b=el<HTMLButtonElement>(id),active=s.active&&(id==='practiceSalvo')===(session==='playground'),pressed=String(active),count=String(active?s.locked.length:0),state=active?(s.locked.length===s.capacity?'full':'scan'):'idle';if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);if(b.dataset.lockCount!==count)b.dataset.lockCount=count;if(b.dataset.lockState!==state)b.dataset.lockState=state;}
 const activeId=session==='playground'?'practiceSalvo':'missile',button=el(activeId),badge=el(activeId==='missile'?'missileBadge':'practiceSalvoBadge'),label=button.querySelector('small')!;
 const cd=hero.missileCooldown,payload=hero.missileProfile.targets+'×'+hero.missileProfile.perTarget;
 const value=session==='playground'?'SALVO':'MISSILE';
 const hud=cooldownHUD(session==='playground'&&!prepLoadout?0:cd,hero.missileInterval,combat.hp<=0,s.active);
 setActionState(activeId,hud.state,hud.progress,s.active?'LOCK '+s.locked.length+'/'+s.capacity:hud.state==='ready'?(session==='playground'?'READY':'READY · '+payload):hud.text);
 const badgeValue=s.active?s.locked.length+'/'+s.capacity:session==='playground'&&!prepLoadout?'':cd>0?cd.toFixed(1)+'s':payload;
 if(label.textContent!==value)label.textContent=value;if(badge.textContent!==badgeValue)badge.textContent=badgeValue;
}
function beginSpecial(source:string){if(!specialReady())return false;void battleAudio.unlock();const ok=specialInput.press(source);if(ok&&fullSalvo)salvoSource=source;renderSpecial();return ok;}
function releaseSpecial(source:string){specialInput.release(source);if(!specialInput.held){endSalvoDrag();lockDisplay.clear();}renderSpecial();}
function cancelSpecial(source?:string){specialInput.cancel(source);if(!specialInput.held){endSalvoDrag();lockDisplay.clear();}renderSpecial();}
function releaseControls(){
 padMove.x=padMove.z=0;padArmy=false;game?.classList.remove('pad-army');
 cancelSpecial();stopPickup();keys.clear();joystick.x=joystick.z=0;pointer=null;touchId=null;
 el('knob').style.transform='translate(0px,0px)';
}
const clearInput=()=>{padInput.reset();fullSalvo?.reset();salvoBackstep=0;if(sector)sector.visible=false;releaseControls();};
let pendingDraw=false;
function reset(){debrief?.reset();playerCrash.clear();rivalCrash.clear();game.dataset.crash='clear';reviewDelay=0;pendingDraw=false;retreat?.reset();productionMotion?.resetContact();comms?.reset();map=false;el('overview').setAttribute('aria-pressed','false');match.reset();awareness.reset();radarClock=0;warTtl=0;phaseName='OPENING';lastOrangeHp=lastBlueHp=HQ_HP;assaultShown=false;el('warToast').hidden=true;el('battleAlert').hidden=true;el('matchEnd').hidden=true;resetReportCopy();respawn.hidden=true;pilot=start();const trial=session==='playground'?mechVisual?.trial:undefined;if(trial){trial.reset();Object.assign(pilot,trial.start);}else if((mechVisual.backstepPreview||mechVisual.review)&&session==='playground'){pilot.x=mechVisual.review?.bastionDemo?-34:-21;pilot.z=0;}presentation.reset(pilot);previousVisualHeading=pilot.heading;tilt=0;acc=0;camX=pilot.x;camZ=pilot.z;clearInput();acc=0;ground=false;form=0;walk=0;groundVisualSpeed=0;demoTime=0;hasMark=false;bastionMotion?.reset();lastAimMove=undefined;lastBackstep=labSpin=labRotorSpeed=labAim=0;combat.reset();showForm(0,true);vegetation?.reset();city?.reset();army.cards=activeDeck;rival.cards=enemyDeck;army.reset();territory.reset();renderDispatchFocus();hero.reset();if(prepLoadout&&session==='playground'){hero.configureLoadout(prepLoadout.modules);if(hero.has('armor')){const next=applyArmorUpgrade(combat.hp,combat.maxHp,false);combat.maxHp=next.maxHp;combat.hp=next.hp;}if(hero.has('cargo'))army.capacity++;game.dataset.campaignLoadout=hero.chosen.map(c=>c.id).join(',');game.dataset.campaignMaxHp=String(combat.maxHp);game.dataset.campaignMissileInterval=String(hero.missileInterval);}rival.reset(strategyOptions(route.searchParams));report.reset();report.sample(0,match.blue,match.orange,territory.posts.map(p=>p.owner));combat.rival=session==='match'?rival:null;rival.root.visible=session==='match';practiceSalvoCount=0;half=frustumTarget();choiceMode='closed';el('heroChoices').hidden=true;choiceKey='';firstOfferShown=false;renderHero();el('transform').setAttribute('aria-pressed','false');renderTransformIcon();el('notice').textContent='Battle reset.';if(trial){transform();el('notice').textContent='Motion trial · range clear';}else if(mechVisual.backstepPreview&&session==='playground'){transform();spawn(7);el('notice').textContent='BACKSTEP · retreat from the front target';}else if(session==='playground'&&mechVisual.review){transform();el('practiceNotice').textContent=playable?'BASTION · 自由驾驶':'R4.3 · 选择训练动作';}else if(session==='playground')placeTargets();
 if(life&&session==='match'){
  hero.configureLoadout([]);combat.rival=null;rival.hp=0;rival.root.visible=false;
  life.start(army,combat,territory,pilot);presentation.reset(pilot);camX=pilot.x;camZ=pilot.z;half=frustumTarget();
 }
 if(campaignF0&&session==='match'){
  // Seed only field units, with the real infantry waiting for player pickup.
  // Existing AI and combat act on the spawned units; no opposing ace or factory waves.
  f0Probe!.reset();f0Rng=f0Random();f0ViewHistory=[{at:0,view:f0View}];f0Pitch=f0Camera(f0View,0).pitch;half=frustumTarget();
  army.auto.clear();combat.rival=null;rival.hp=0;rival.root.visible=false;
  for(const entry of F0_FRIENDS){const card=unitCatalog.find(c=>c.id===entry.role)!;if(!army.spawnFormationUnit(card,entry.x,entry.z,0))throw Error('F0 friendly spawn failed');army.units.at(-1)!.trainingWait=true;}
  for(const entry of F0_ENEMIES){const card=unitCatalog.find(c=>c.id===entry.role)!;if(!combat.spawnUnit(card,entry.x,entry.z,0))throw Error('F0 enemy spawn failed');}
  combat.onEnemyDamageResolved=event=>f0Probe!.impact(event,match.elapsed);
  game.dataset.f0Position=JSON.stringify({x:pilot.x,z:pilot.z,form,hp:combat.hp,cargo:army.cargo.length,foes:combat.enemies.length});game.dataset.f0Camera=JSON.stringify({view:f0View,half,pitch:f0Pitch,fov:perspectiveCamera.fov});f0Render();
 }
 if(session==='match'&&squadDuel){
  // Review only. Both crews use the actual pickup, landing and buff paths.
  pilot.x=-8;camX=pilot.x;presentation.reset(pilot);
  rival.reset({seed:2,style:'escort'});
  rival.root.position.set(21,5,0);
  for(const card of [deck[1],deck[1],deck[4]]){
   if(combat.spawnUnit(card,21,0,0))rival.pickupField(combat,combat.enemies[combat.enemies.length-1]);
  }
  rival.drop(combat);
 }
 if(session==='match'&&demoCargo){
  army.capacity=demoCargo.length;
  for(const card of demoCargo){
   if(army.spawnFormationUnit(card,pilot.x,pilot.z,0))army.pickup(pilot.x,pilot.z,true,territory);
  }
 }
 focusBattlefield();}
function toggleMap(){map=!map;el('overview').setAttribute('aria-pressed',String(map));updateCameraFrustum();}
scope.events(window).addEventListener('keydown',e=>{
 if(life?.feed?.active){
  e.preventDefault();
  if(!e.repeat&&['Escape','Enter',' '].includes(e.key))life.feed.dismiss();
  return;
 }
 if(life?.frozen||life&&document.hidden)return;
 if(upgradePaused){
  if(e.key==='Escape'||e.key.toLowerCase()==='q'){e.preventDefault();if(!e.repeat)el('closeChoices').click();}
  return;
 }
 if(simBuilding||liveSortie.active||!el('deckDialog').hidden||!el('panel').hidden||!el('updateNotice').hidden||e.defaultPrevented||e.target instanceof Element&&e.target.closest('input,select,textarea,[contenteditable],a[href],#panel,#heroChoices,#matchEnd'))return;
 // In active desktop gameplay Space belongs to transformation, not a focused HUD button.
 if(el('game').dataset.layout!=='desktop'&&e.target instanceof HTMLButtonElement&&e.key===' '&&e.target!==el('transform'))return;const k=e.key.toLowerCase();if(match.outcome!=='playing'&&k!=='r')return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','m','r',' ','e','q','f','g','c','t','1','2','3','4','5'].includes(k)){e.preventDefault();keys.add(k);if(!e.repeat&&k==='m')toggleMap();if(!e.repeat&&k==='r'&&game.dataset.productionMatch!=='true'){if(campaignF0){enterMode('match');setPanel(true);}else reset();}if(!e.repeat&&k===' ')transform();if(!e.repeat&&k==='e')drop();if(!e.repeat&&k==='q')toggleChoices();if(!e.repeat&&k==='t'&&session==='playground')placeTargets();if(!e.repeat&&k==='f')beginSpecial('key');if(!e.repeat&&k==='g')activate();if(!e.repeat&&k==='c')beginPickup('key');if(session==='match'&&!life&&!campaignF0&&!e.repeat&&/^[1-5]$/.test(k))army.toggleAuto(activeDeck[Number(k)-1]);}});
scope.events(window).addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(e.key.toLowerCase()==='c')stopPickup('key');if(e.key.toLowerCase()==='f'){e.preventDefault();releaseSpecial('key');}});
scope.events(window).addEventListener('blur',clearInput);scope.events(document).addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
let pointer:number|null=null,touchId:number|null=null;
const stick=el('stick'),game=el('game'),touchMedia=matchMedia('(pointer: coarse)'),hoverMedia=matchMedia('(hover: hover)'),fineMedia=matchMedia('(pointer: fine)');
 let layoutPreference:LayoutPreference='auto';try{layoutPreference=parseLayout(localStorage.getItem('skyfront.layout'));}catch{}
 el<HTMLSelectElement>('layoutMode').value=layoutPreference;
 function chooseLayout(value:LayoutPreference){layoutPreference=value;try{localStorage.setItem('skyfront.layout',value);}catch{}el<HTMLSelectElement>('layoutMode').value=value;clearInput();updateLayout();}
 el<HTMLSelectElement>('layoutMode').onchange=e=>chooseLayout(parseLayout((e.target as HTMLSelectElement).value));
const heroHud=el('heroHud'),armyHud=el('armyHud');
let detailsOpen=false,compactHud=true;
function updateArmyDetails(){armyHud.classList.toggle('detailsOpen',detailsOpen||!compactHud);el('armyDetails').setAttribute('aria-expanded',String(detailsOpen||!compactHud));el('armyDetails').querySelector('.legacyLabel')!.textContent=detailsOpen||!compactHud?'DETAILS ▾':'DETAILS ▴';}
el('armyDetails').onclick=()=>{if(!compactHud){compactHud=true;el<HTMLInputElement>('compactHud').checked=true;detailsOpen=false;}else detailsOpen=!detailsOpen;updateArmyDetails();};
el<HTMLInputElement>('compactHud').onchange=e=>{compactHud=(e.target as HTMLInputElement).checked;detailsOpen=false;updateArmyDetails();};
updateArmyDetails();
function updateLayout(){
 const v=window.visualViewport,w=Math.round(v?.width??window.innerWidth),h=Math.round(v?.height??window.innerHeight);
 const mode=resolveLayout(layoutPreference,{coarse:touchMedia.matches,hover:hoverMedia.matches,fine:fineMedia.matches,touchPoints:navigator.maxTouchPoints,width:w,height:h}),mobile=mode==='touch';
 const changed=game.dataset.layout!==mode;if(changed)clearInput();game.dataset.layout=mode;
 game.classList.toggle('desktop-layout',!mobile);el('layoutDetected').textContent='Active: '+(mobile?'Mobile / touch':'PC / keyboard & mouse');el('compactRow').hidden=!mobile;
 const surface=landscapeSurface(w,h,mobile),previous=virtualLandscape;virtualLandscape=surface.rotated;
 const app=el('app');app.dataset.rotation=virtualLandscape?'clockwise':'native';
 document.documentElement.style.setProperty('--view-w',surface.width+'px');document.documentElement.style.setProperty('--view-h',surface.height+'px');
 // Transform origin is top-left. Translation by the physical width keeps the
 // rotated logical landscape entirely inside the actual visual viewport.
 app.style.setProperty('--rotation-shift',w+'px');
 game.classList.toggle('touch-layout',mobile);
 if(mobile&&heroHud.parentElement!==game)game.appendChild(heroHud);
 if(!mobile&&heroHud.parentElement!==game)game.appendChild(heroHud);
 if(previous!==virtualLandscape){clearInput();acc=0;presentation.reset(pilot);}
 el('layoutDetected').textContent='Active: '+(mobile?(virtualLandscape?'Mobile / virtual landscape':'Mobile / native landscape'):'PC / keyboard & mouse');
 resize();
}
scope.events(window).addEventListener('resize',updateLayout);scope.events(window).addEventListener('orientationchange',()=>{clearInput();updateLayout();});
scope.events(window.visualViewport)?.addEventListener('resize',updateLayout);scope.events(window).addEventListener('pageshow',updateLayout);scope.events(document).addEventListener('visibilitychange',()=>{if(!document.hidden)updateLayout();});for(const media of [touchMedia,hoverMedia,fineMedia])scope.events(media).addEventListener('change',updateLayout);updateLayout();
function moveStick(clientX:number,clientY:number){const r=stick.getBoundingClientRect(),w=stick.clientWidth,h=stick.clientHeight;const v=stickVector(clientX-r.left-r.width/2,clientY-r.top-r.height/2,w,h,virtualLandscape);joystick.x=v.x;joystick.z=v.z;el('knob').style.transform='translate('+joystick.x*w*.28+'px,'+joystick.z*h*.28+'px)';}
// Scroll in logical Y even when the system's physical Y is horizontal to the game.
for(const scroll of [el('panel'),el('heroChoices'),el('deckBody'),el('matchEnd').querySelector<HTMLElement>('.resultBody')!,el('updateNotice')]){
 let active:number|null=null,lastX=0,lastY=0,total=0;
 scroll.addEventListener('touchstart',e=>{if(!virtualLandscape||e.target instanceof Element&&e.target.closest('input,select,textarea'))return;if(active!==null&&Array.from(e.touches).some(t=>t.identifier===active))return;const t=e.changedTouches[0];if(!t)return;active=t.identifier;lastX=t.clientX;lastY=t.clientY;total=0;},{passive:true});
 scroll.addEventListener('touchmove',e=>{if(!virtualLandscape||active===null)return;const t=Array.from(e.changedTouches).find(v=>v.identifier===active);if(!t)return;const d=logicalDelta(t.clientX-lastX,t.clientY-lastY,true);lastX=t.clientX;lastY=t.clientY;total+=Math.abs(d.y);if(total>4&&scroll.scrollHeight>scroll.clientHeight){if(e.cancelable)e.preventDefault();scroll.scrollTop=Math.max(0,Math.min(scroll.scrollHeight-scroll.clientHeight,scroll.scrollTop-d.y));}},{passive:false});
 const end=(e:TouchEvent)=>{if(Array.from(e.changedTouches).some(t=>t.identifier===active))active=null;};
 scroll.addEventListener('touchend',end,{passive:true});scroll.addEventListener('touchcancel',end,{passive:true});
}
function neutralStick(){joystick.x=joystick.z=0;el('knob').style.transform='translate(0px,0px)';}
stick.addEventListener('touchstart',e=>{e.preventDefault();if(touchId!==null)return;const t=e.changedTouches[0];if(!t)return;touchId=t.identifier;moveStick(t.clientX,t.clientY);},{passive:false});
stick.addEventListener('touchmove',e=>{e.preventDefault();const t=Array.from(e.changedTouches).find(t=>t.identifier===touchId);if(t)moveStick(t.clientX,t.clientY);},{passive:false});
function endTouch(e:TouchEvent){e.preventDefault();if(Array.from(e.changedTouches).some(t=>t.identifier===touchId)){touchId=null;neutralStick();}}
stick.addEventListener('touchend',endTouch,{passive:false});stick.addEventListener('touchcancel',endTouch,{passive:false});
stick.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||pointer!==null)return;pointer=e.pointerId;stick.setPointerCapture(pointer);moveStick(e.clientX,e.clientY);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===pointer)moveStick(e.clientX,e.clientY);});
function endStick(e:PointerEvent){if(e.pointerId!==pointer)return;pointer=null;neutralStick();}
stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);stick.addEventListener('lostpointercapture',endStick);
// Independent touch actions: a second finger can operate buttons while the first holds the joystick.
// preventDefault suppresses synthetic mouse clicks on iOS; regular click remains for mouse/keyboard.
game.addEventListener('touchstart',e=>{
 const target=e.target instanceof Element?e.target.closest<HTMLButtonElement>('button'):null;
 if(!target||target.disabled||!target.closest('.actions,#topTools,#cards,#heroHud,#heroChoices,#armyDetails,#minimap'))return;
 if(target.id==='load'||target.id==='missile'||target.id==='practiceSalvo'||target.id==='reset'||target.id==='startBattle'||target.closest('#heroChoices'))return;e.preventDefault();target.click();
},{passive:false});
el('overview').onclick=toggleMap;el('minimap').onclick=toggleMap;el('reset').onclick=()=>{if(campaignF0){enterMode('match');setPanel(true);}else reset();};el('replay').onclick=()=>{if(campaignF0){enterMode('match');setPanel(true);return;}if(scope.runtime){transitionTo(rematchHref({setup:{cards:activeDeck,opponent:opponentMode},frame:battleFrame,enemy:enemyDeck,rivalFrame}));return;}enterMode('match');if(!playable)beginLiveSortie();};el('exportBattleReport').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(battleReportData(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='skyfront-'+CURRENT_VERSION+'-battle.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
function showResult(sample=false,play=true){
 const outcome=match.outcome;
 if(outcome==='playing')return;
 clearInput();
 el('matchEnd').dataset.outcome=outcome;
 el('matchResult').textContent=campaignF0?'FIELD WINDOW ENDED':outcome.toUpperCase();
 el('matchSummary').textContent='HQ '+Math.ceil(match.blue)+' / '+Math.ceil(match.orange)+' · Outposts '+territory.blue+' / '+territory.orange+' · LV '+hero.level+' · Kills '+combat.kills;
 el('matchStats').innerHTML=[['DURATION',formatTime(match.elapsed)],['AUTO DEPLOY · BLUE / RED',army.autoDeployed+' / '+rival.autoDeployed],['AIRLIFT · BLUE / RED',army.deployed+' / '+rival.deployed],['CAPTURES / LOST',awareness.captures+' / '+awareness.losses],['CONTROL · BLUE / ORANGE',Math.round(awareness.blueSeconds)+'s / '+Math.round(awareness.orangeSeconds)+'s'],['HQ DAMAGE DEALT · BLUE / RED',Math.round(HQ_HP-match.orange)+' / '+Math.round(HQ_HP-match.blue)],['HQ · HELICOPTER',Math.round(match.hqDamage.orange.helicopter)+' / '+Math.round(match.hqDamage.blue.helicopter)],['HQ · GROUND ARMY',Math.round(match.hqDamage.orange.ground)+' / '+Math.round(match.hqDamage.blue.ground)],['HQ · HERO',Math.round(match.hqDamage.orange.hero)+' / '+Math.round(match.hqDamage.blue.hero)],['UNIT LOSSES · BLUE / RED',(army.groundLosses+army.units.filter(u=>u.hp<=0).length)+' / '+(combat.kills-combat.rivalKills)],['HERO LEVEL · BLUE / RED',hero.level+' / '+rival.hero.level],['RIVAL TAKEDOWNS / DEATHS',combat.rivalKills+' / '+match.deaths],['FIELD REPAIR HP · BLUE / RED',Math.round(territory.repairs.healed.blue)+' / '+Math.round(territory.repairs.healed.orange)],['FIELD TRANSFERS · BLUE / RED',army.fieldDeployed+' / '+rival.fieldDeployed],['AIRLIFT SUPPORT · BLUE / RED',army.tactics.airliftDispatches+' / '+rival.tactics.airliftDispatches]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('');
 el('matchBuild').innerHTML='<small>YOUR BUILD</small><div>'+hero.chosen.map(c=>'<span data-branch="'+c.branch+'" title="'+c.desc+'">'+c.name+'</span>').join('')+'</div><small>RIVAL BUILD</small><div>'+rival.hero.chosen.map(c=>'<span data-branch="'+c.branch+'" title="'+c.desc+'">'+c.name+'</span>').join('')+'</div>';
 el('matchOverview').innerHTML=[['TIME',formatTime(match.elapsed)],['YOUR HQ',String(Math.ceil(match.blue))],['RIVAL HQ',String(Math.ceil(match.orange))],['OUTPOSTS',territory.blue+' / '+territory.orange]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('');
 const resultDeck=(cards:readonly Card[])=>'<span class="resultUnitStrip">'+cards.map(c=>'<span class="resultUnit" title="'+c.name+'"><span class="hudIcon icon-'+c.id+'" aria-hidden="true"></span><b>'+c.icon+'</b></span>').join('')+'</span>';
 el('matchDecks').innerHTML='<div data-side="blue"><small>YOUR ARMY</small>'+resultDeck(activeDeck)+'</div><div data-side="orange"><small>RIVAL ARMY</small>'+resultDeck(enemyDeck)+'</div>';
 el('battleReport').innerHTML=reportMarkup(report,activeDeck,enemyDeck);
 el<HTMLDetailsElement>('resultDetails').open=false;
 el('matchEnd').hidden=false;
 el('matchEnd').querySelector('.resultBody')!.scrollTop=0;refreshUpdateUI();
 if(debrief){
  comms?.stop();
  debrief.show(outcome,match.elapsed>=MATCH_SECONDS,{time:formatTime(match.elapsed),blue:match.blue,orange:match.orange,
   posts:[territory.blue,territory.orange],kills:combat.kills,level:hero.level,deaths:match.deaths},sample,play);
 }
}
function sampleReport(result:Result,play=true){
 enemyDeck=rivalDeck(activeDeck,opponentMode);
 enterMode('match');
 const tie=result==='draw',win=result==='victory';
 for(const [pilot,count] of [[hero,win?5:4],[rival.hero,win?4:5]] as const){
  for(let i=0;i<count;i++){
   pilot.grantDebug();
   if(pilot.offers.length)pilot.choose(pilot.offers[0].id);
  }
 }
 const duration=tie?MATCH_SECONDS:win?286:338;
 const hp=tie?[264,264]:win?[492,0]:[0,318];
 const owners=territory.posts.map((post,i)=>{
  post.owner=i===0?'blue':i===1?'orange':tie?'neutral':win?'blue':'orange';
  return post.owner;
 });
 for(const [index,side] of (['blue','orange'] as const).entries()){
  const attack=HQ_HP-hp[1-index],target=side==='blue'?'orange':'blue';
  match.damage(target,attack*.5,'ground');match.damage(target,attack*.25,'hero');match.damage(target,attack*.25,'helicopter');
  const cards=side==='blue'?activeDeck:enemyDeck;
  cards.forEach(({id},i)=>{
   report.add(side,id,'built',8-i);
   report.add(side,id,'dispatch',7-i);
   report.add(side,id,'damage',Math.round(attack*(1.4-i*.2)));
   report.add(side,id,'kills',5-i);
  });
 }
 combat.kills=win?24:tie?18:12;combat.rivalKills=win?3:1;match.deaths=win?1:tie?2:4;
 awareness.captures=win?5:3;awareness.losses=awareness.captures-territory.blue;
 awareness.blueSeconds=duration*(win?.87:.69);awareness.orangeSeconds=duration*(win?.65:.81);
 match.update(duration,territory.blue,territory.orange);
 report.sample(duration*.55,Math.round((HQ_HP+match.blue)/2),Math.round((HQ_HP+match.orange)/2),owners);
 report.sample(duration,match.blue,match.orange,owners,true);
 showResult(true,play);
}
function battleReportData(){return {...(f0Probe?{campaignF0:{reference:F0_REFERENCE_VERSION,referenceCommit:F0_REFERENCE_COMMIT,seed:F0_SEED,view:f0View,viewHistory:f0ViewHistory,evidence:f0Probe.snapshot()}}:{}),...(el('matchEnd').hasAttribute('data-sample')||demoCargo?{sample:true}:{}),version:CURRENT_VERSION,frame:battleFrame,rivalFrame,rivalStrategy:rival.strategy.report(),lastStand:{blue:army.stand.report(),orange:rival.stand.report()},squads:{blue:army.squad.report(),orange:rival.squad.report()},...(rival.bastion?{rivalFullSalvoCasts:rival.bastion.casts,rivalBastionAI:{...rival.bastionAI}}:{rivalVanguardAI:{...rival.vanguardAI}}),...(playable?{fullSalvoCasts:practiceSalvoCount}:{}),outcome:match.outcome,elapsed:match.elapsed,blueDeck:activeDeck.map(c=>c.id),orangeDeck:enemyDeck.map(c=>c.id),hqDamage:match.hqDamage,summary:{blueHQ:match.blue,orangeHQ:match.orange,bluePosts:territory.blue,orangePosts:territory.orange,bluePostSeconds:awareness.blueSeconds,orangePostSeconds:awareness.orangeSeconds,blueLevel:hero.level,orangeLevel:rival.hero.level,blueBuild:hero.chosen.map(c=>c.id),orangeBuild:rival.hero.chosen.map(c=>c.id),blueDeaths:match.deaths,orangeDeaths:combat.rivalKills,blueKills:combat.kills,orangeKills:rival.kills,blueFieldRepair:territory.repairs.healed.blue,orangeFieldRepair:territory.repairs.healed.orange},...report.snapshot()};}
let reportCopyEpoch=0;
function resetReportCopy(){reportCopyEpoch++;el('copyReportLabel').textContent='COPY BATTLE REPORT';el('copyReportStatus').textContent='';el('copyReportFallback').hidden=true;el<HTMLTextAreaElement>('copyReportText').value='';el<HTMLButtonElement>('copyBattleReport').disabled=false;}
function copyReportLegacy(text:string){const input=document.createElement('textarea');input.value=text;input.readOnly=true;input.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;font-size:16px;';document.body.append(input);try{input.focus({preventScroll:true});input.select();input.setSelectionRange(0,text.length);return typeof document.execCommand==='function'&&document.execCommand('copy');}catch{return false;}finally{input.remove();}}
el('copyBattleReport').onclick=async()=>{const epoch=++reportCopyEpoch,button=el<HTMLButtonElement>('copyBattleReport'),text=JSON.stringify(battleReportData());button.disabled=true;let copied=false;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);copied=true;}else copied=copyReportLegacy(text);}catch{if(epoch===reportCopyEpoch)copied=copyReportLegacy(text);}
 if(epoch!==reportCopyEpoch)return;button.disabled=false;el('copyReportLabel').textContent=copied?'REPORT COPIED':'COPY BATTLE REPORT';el('copyReportStatus').textContent=copied?'Paste into chat':'Select all and copy below';el('copyReportFallback').hidden=copied;if(!copied){const input=el<HTMLTextAreaElement>('copyReportText');input.value=text;input.focus({preventScroll:true});input.select();input.setSelectionRange(0,text.length);}
};
el('closeReportFallback').onclick=()=>{el('copyReportFallback').hidden=true;el('copyReportStatus').textContent='';el('copyBattleReport').focus({preventScroll:true});};el('changeDeck').onclick=()=>{if(scope.runtime)transitionTo('./hangar.html?view=operation&loadout=1');else openDeck();};el('returnPractice').onclick=()=>{if(prepLoadout)transitionTo(simulatorReturn());else if(scope.runtime)transitionTo('./hangar.html');else enterMode('playground');};if(scope.runtime)el('returnPractice').textContent='RETURN TO HUB';el('startBattle').onclick=()=>{if(campaignF0){setPanel(true);return;}if(session==='playground'&&simRequested){transitionTo(simulatorReturn());return;}if(session==='playground'&&game.dataset.layout==='touch'&&autoImmersive&&!autoAttempted){autoAttempted=true;void launchImmersive(true);}if(session==='playground')openDeck();else enterMode('playground');};el('practiceTargets').onclick=()=>placeTargets();el<HTMLInputElement>('inspectMech').onchange=e=>{inspectMech=session==='playground'&&(e.target as HTMLInputElement).checked;if(inspectMech){facilityView='';el<HTMLSelectElement>('facilityView').value='';}setPanel(false);};el<HTMLSelectElement>('facilityView').onchange=e=>{facilityView=session==='playground'?(e.target as HTMLSelectElement).value:'';if(session==='playground'&&facilityView==='ruins'){city?.reset();for(const [i,b] of city!.buildings.slice(3,7).entries())if(i>0)city?.impact(b.s.x,b.s.z,b.max*[0,.42,.78,1][i],0);}inspectMech=false;el<HTMLInputElement>('inspectMech').checked=false;setPanel(false);};el<HTMLSelectElement>('inspectAngle').onchange=e=>{inspectAngle=(e.target as HTMLSelectElement).value;};el('transform').onclick=()=>{transform();el('transform').blur();};
function placeTargets(){
 if(simRequested&&session==='playground'){courseGoals=new CourseObjectives(simCourse);renderCourseGoals();}
 if(simRequested&&session==='playground'&&simCourse!=='free'){cancelSpecial();fullSalvo?.reset();combat.clear();flightGate=0;simulator?.setCourse(simCourse);if(simCourse==='airlift'){Object.assign(pilot,airliftPad,{vx:0,vz:0});presentation.reset(pilot);camX=pilot.x;camZ=pilot.z;army.reset();army.auto.clear();const inf=unitCatalog.find(c=>c.id==='infantry')!;for(const z of [-1.8,0,1.8])army.spawnFormationUnit(inf,airliftPad.x,z,0);for(const u of army.units)u.trainingWait=true;territory.reset();}else for(const target of courseTargets(simCourse)){const card=unitCatalog.find(c=>c.id===target.id)!;combat.spawnUnit(card,target.x,target.z,nearestLane(target.z));}el('practiceNotice').textContent=courseInfo(simCourse).brief;practiceSalvoCount=0;return;}
 if(simRequested&&session==='playground')simulator?.setCourse('free');
 cancelSpecial();combat.clear();const positions=trainingPositions(pilot.x,pilot.z,pilot.heading);
 for(const p of positions)combat.spawn(p.x,p.z);
 el('practiceNotice').textContent=positions.length?positions.length+' stationary targets · land / close in to slash':'Move to open ground and try again';
 practiceSalvoCount=0;
}
function armyLineup(){
 if(session!=='playground')return;
 const offsets=[0,Math.PI/2,-Math.PI/2,Math.PI];const layouts=offsets.flatMap(angle=>[7,4,10].flatMap(distance=>[4.6,3.9].map(spacing=>unitCatalog.map((card,i)=>{const heading=pilot.heading+angle,forward=distance+Math.floor(i/4)*5.7,lateral=(i%4-1.5)*spacing;return {card,x:pilot.x+Math.sin(heading)*forward+Math.cos(heading)*lateral,z:pilot.z+Math.cos(heading)*forward-Math.sin(heading)*lateral};}))));
 const candidates=layouts.find(layout=>layout.every(p=>walkable(p.x,p.z)));if(!candidates){el('notice').textContent='Move to open ground for the eight-role lineup.';return;}
 combat.clear();for(const p of candidates)combat.spawnUnit(p.card,p.x,p.z,nearestLane(p.z));
 el('practiceNotice').textContent='ARMY LINEUP · INF / TNK / ART / AA / REP / HEL / RKT / HTK';setPanel(false);
}
function enterMode(mode:SessionMode){
 if(prepLoadout&&mode!=='playground')return;
 if(simBuilding)finishSimulatorBuild();
 liveSortie.cancel();restoreEntryQuality();battleBoundary.update(0,0,false);if(entryScenery)entryScenery.visible=false;entryWake?.hide();perspectiveCamera.fov=22;perspectiveCamera.updateProjectionMatrix();
 el('deckDialog').hidden=true;
 combat.onHeroDown=mode==='match'?(side=>{presentHeroLoss(side);if(f0Probe&&side==='player')f0Probe.down(match.elapsed);}):undefined;
 session=mode;inspectMech=false;facilityView='';el<HTMLSelectElement>('facilityView').value='';el<HTMLInputElement>('inspectMech').checked=false;
 const practice=mode==='playground',vr=practice&&simRequested;game.dataset.training=vr?'vr':practice?'classic':'none';simulator?.setActive(vr);terrainArt.visible=territoryArt.visible=!vr;simMusic?.setActive(vr);el('practiceHud').querySelector('.practiceKicker')!.textContent=vr?courseInfo(simCourse).title:playable?'BASTION / TRAINING':'VANGUARD / TRAINING';game.dataset.course=vr?simCourse:'none';combat.onTrainingHit=vr?(kind,air,killed)=>{if(kind==='rifle')courseEvent('rifleHit');else if(kind==='saber'&&killed)courseEvent('saberKill');else if(kind==='missile'&&air)courseEvent('airMissileHit');}:null;renderCourseGoals();if(simCoursePicker){simCoursePicker.hidden=!vr;simCourseSelect.value=simCourse;}renderer.domElement.setAttribute('aria-label',vr?'3D VR training arena':'3D battlefield');for(const n of el('panel').querySelectorAll<HTMLElement>('[data-lab-playground]'))n.hidden=!practice;
 for(const n of el('panel').querySelectorAll<HTMLDetailsElement>('.labGroup'))n.open=false;
 el('labMode').textContent=vr?'SIMULATOR':practice?'PLAYGROUND':'LIVE BATTLE';el('labStart').textContent=practice?'Start battle':'Return to Playground';el('labReset').textContent=practice?'Reset scenario':'Reset match';el('panel').scrollTop=0;
 game.classList.toggle('practice',mode==='playground');game.dataset.session=mode;
 const formal=scope.runtime&&!practice;game.dataset.productionMatch=String(formal);el('lab').setAttribute('aria-label',formal?'Pause menu':'Battle Lab');el('lab').title=formal?'Pause menu':'Battle Lab';el('lab').querySelector('.legacyLabel')!.textContent=formal?'MENU':'LAB';el('panel').setAttribute('aria-label',formal?'Mission paused':'Battle Lab');el('panelTitle').textContent=formal?'Mission paused':'Battle Lab';el('missionResume').hidden=!formal;el('returnTitle').textContent=formal?'WITHDRAW TO COMMAND HUB ›':'RETURN TO HANGAR ↗';
 el('startBattle').innerHTML=mode==='playground'?'<span class="hudIcon icon-target" aria-hidden="true"></span><span class="modeLabel">START BATTLE</span>':'<span class="hudIcon icon-flight" aria-hidden="true"></span><span class="modeLabel">PLAYGROUND</span>';el('startBattle').setAttribute('aria-label',mode==='playground'?'Start battle':'Return to playground');el('startBattle').title=mode==='playground'?'Start battle':'Return to playground';
 el('statusMode')?.replaceChildren(vr?(prepLoadout?'CAMPAIGN REFIT TEST':'SIMULATOR'):practice?'PLAYGROUND':'BATTLE');
 if(vr){if(prepLoadout){el('heroDebug').hidden=true;el('practiceHud').querySelector('.practiceKicker')!.textContent='CAMPAIGN / REFIT TEST';}el('startBattle').innerHTML='<span class="modeLabel">EXIT SIM</span>';if(story?.valleyChinese&&prepLoadout){
  el('startBattle').textContent='退出模拟';
  el('practiceHud').querySelector('.practiceKicker')!.textContent='战役 / 模拟试装';
 }el('startBattle').setAttribute('aria-label',story?.valleyChinese?'返回指挥室':'Exit simulator to Command Hub');el('startBattle').title='Exit simulator to Command Hub';el('returnTitle').setAttribute('href',simulatorReturn());el('returnTitle').textContent='RETURN TO COMMAND HUB ›';}else el('returnTitle').setAttribute('href','./hangar.html');
 if(simMusicButton)simMusicButton.hidden=!vr;
 if(mode==='match'){Object.assign(config,battleDefaults);if(playable){bastionBattleView=true;weakPerspective=true;el<HTMLSelectElement>('cameraStyle').value='perspective';game.dataset.bastionCamera='battle';}renderSettings();}else if(mechVisual.trial){Object.assign(config,labDefaults);renderSettings();}
 setPanel(false);reset();refreshUpdateUI();if(campaignF0&&mode==='match'){game.dataset.campaignF0='true';el('statusMode').textContent='CAMPAIGN F0';el('labMode').textContent='FIELD FIXTURE · '+F0_SEED;el('panelTitle').textContent='Campaign F0 Lab';el('returnTitle').setAttribute('href','./campaign-development.html');el('returnTitle').textContent='DEVELOPMENT RECORD ↗';el('labReset').textContent='Reset fixture';el('missionResume').hidden=true;}
}
function drop(){if(life&&!life.canDrop(pilot))return;const infantry=airliftPractice()&&army.cargo.some(c=>c.id==='infantry');const before=army.fieldDeployed,carriedInf=army.cargo.some(c=>c.id==='infantry');if(!simBuilding&&(session==='match'||airliftPractice())&&match.outcome==='playing'&&combat.hp>0&&army.drop(pilot.x,pilot.z,!ground&&form<.05,config.altitude,hero.has('shield'))){life?.director.drop(pilot);battleAudio.play('deploy',pilot);if(f0Probe&&carriedInf&&army.fieldDeployed>before&&Math.hypot(pilot.x-F0_DROP.x,pilot.z-F0_DROP.z)<=4)f0Probe.mark('field-drop',match.elapsed);if(infantry&&inDropZone(pilot)){courseEvent('arrive');courseEvent('drop');}}}
const loadButton=el<HTMLButtonElement>('load');
loadButton.addEventListener('pointerdown',e=>{if(e.button!==0||pickupPointer!==null)return;e.preventDefault();if(beginPickup('button')){pickupPointer=e.pointerId;loadButton.setPointerCapture(e.pointerId);}});
function endLoad(e:PointerEvent){if(e.pointerId===pickupPointer)stopPickup('button');}
loadButton.addEventListener('pointerup',endLoad);loadButton.addEventListener('pointercancel',endLoad);loadButton.addEventListener('lostpointercapture',endLoad);loadButton.addEventListener('contextmenu',e=>e.preventDefault());
loadButton.onclick=e=>{if(e.detail===0&&!pickupHeld)pickupOne();};
scope.own(bindBattleMouse(renderer.domElement,window,{
 enabled:()=>!upgradePaused&&!simBuilding&&!liveSortie.active&&game.dataset.layout==='desktop'&&match.outcome==='playing'&&el('deckDialog').hidden&&el('panel').hidden,
 load:()=>{focusBattlefield();beginPickup('mouse');},release:()=>stopPickup('mouse'),
 missile:()=>{focusBattlefield();beginSpecial('mouse');},missileRelease:()=>releaseSpecial('mouse'),missileCancel:()=>cancelSpecial('mouse')
}));
for(const id of ['missile','practiceSalvo']){
 const button=el<HTMLButtonElement>(id);
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;e.preventDefault();
  if(beginSpecial('pointer:'+e.pointerId)){
   button.setPointerCapture(e.pointerId);
   if(fullSalvo&&(e.pointerType==='touch'||e.pointerType==='pen'||game.dataset.layout==='touch')){
    salvoDrag={id:e.pointerId,x:e.clientX,y:e.clientY};if(aimGuide)aimGuide.hidden=false;renderSpecial();
   }
  }
 });
 button.addEventListener('pointermove',e=>{if(salvoDrag?.id===e.pointerId){e.preventDefault();updateSalvoDrag(e);}});
 button.addEventListener('pointerup',e=>{updateSalvoDrag(e);releaseSpecial('pointer:'+e.pointerId);button.blur();});
 for(const event of ['pointercancel','lostpointercapture'])button.addEventListener(event,e=>cancelSpecial('pointer:'+(e as PointerEvent).pointerId));
 button.addEventListener('contextmenu',e=>e.preventDefault());
 button.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!e.repeat)beginSpecial('button-key:'+id);}});
 button.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();releaseSpecial('button-key:'+id);}});
 button.addEventListener('blur',()=>cancelSpecial('button-key:'+id));
}
el('drop').onclick=()=>{drop();el('drop').blur();};
el('cards').innerHTML=activeDeck.map((c,i)=>liveUnitCard({id:c.id,name:c.name,short:c.icon,cost:c.cost,url:'',count:0,stock:0,on:true},i+1)).join('');
const cardButtons=Array.from(el('cards').querySelectorAll<HTMLButtonElement>('.unitCard'));
 for(const b of cardButtons){const frame=document.createElement('span');frame.className='pad-unit-frame';frame.setAttribute('aria-hidden','true');b.append(frame);}
function applyDeck(cards:readonly Card[]){
 activeDeck=[...cards];if(!life&&!campaignF0&&!prepLoadout)try{localStorage.setItem('skyfront.armyDeck',JSON.stringify(ids(cards)));}catch{}
 cardButtons.forEach((b,i)=>{const c=activeDeck[i];b.dataset.card=c.id;b.setAttribute('aria-label',c.name+' automatic production');b.querySelector('.hudIcon')!.className='hudIcon cl-unit-art icon-'+c.id;b.querySelector('strong')!.textContent=c.icon;b.title=c.name+' · '+c.cost+' credits';});
 const key=Object.keys(PRESETS).find(k=>ids(PRESETS[k as Preset]).join(',')===ids(activeDeck).join(','));
 el<HTMLSelectElement>('deckPreset').value=key??'custom';
}
let draft:Card[]=[];let draftOpponent:string='varied';
const options=Object.entries(deckNames).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('');
el('deckQuick').insertAdjacentHTML('beforeend',options);el('opponentDeck').insertAdjacentHTML('beforeend',options);
function drawDeck(){
 el('deckCount').textContent=draft.length+' / 5';
 el('deckSlots').innerHTML=Array.from({length:5},(_,i)=>{const c=draft[i];return c?'<button type="button" class="filled deckSlot" data-remove="'+c.id+'" aria-label="Remove '+c.name+'"><span class="hudIcon icon-'+c.id+'" aria-hidden="true"></span><b>'+c.icon+'</b><small aria-hidden="true">×</small></button>':'<span class="deckSlot empty" aria-label="Empty slot '+(i+1)+'"><b>+</b></span>';}).join('');
 el('deckChoices').innerHTML=unitCatalog.map(c=>{const selected=draft.includes(c);return '<button type="button" class="deckUnit cl-card" data-unit="'+c.id+'" aria-pressed="'+selected+'" '+(!selected&&draft.length>=5?'disabled':'')+'><span class="cl-card-inner"></span><span class="deckCardTitle">'+c.name+'</span><span class="deckCardCost">'+c.cost+' <small>CR</small></span><span class="hudIcon icon-'+c.id+'" aria-hidden="true"></span><span class="deckCardStats">HP '+c.hp+' · RNG '+c.range+'</span><span class="deckDesc">'+c.desc+'</span><span class="deckCardCheck" aria-hidden="true">'+(selected?'✓':'+')+'</span></button>';}).join('');
 el('deckWarning').textContent=[...(draft.length!==5?['Choose '+(5-draft.length)+' more unit'+(draft.length===4?'':'s')+'.']:[]),...deckWarnings(draft)].join(' ');el('deckWarning').hidden=!el('deckWarning').textContent;
 el('deckCost').textContent=draft.reduce((n,c)=>n+c.cost,0)+' CR · one of each';el('deckLaunch').textContent=draft.length===5?'DEPLOY · START BATTLE':'SELECT '+(5-draft.length)+' MORE';
 el<HTMLButtonElement>('deckLaunch').disabled=draft.length!==5;
}
function openDeck(){debrief?.stop();comms?.stop();void liveSortie.prewarm();clearInput();setPanel(false);draft=[...activeDeck];draftOpponent=opponentMode;el<HTMLSelectElement>('opponentDeck').value=draftOpponent;el<HTMLSelectElement>('deckQuick').value='';el('deckDialog').hidden=false;drawDeck();el('deckBody').scrollTop=0;el('deckCancel').focus({preventScroll:true});}
function closeDeck(){el('deckDialog').hidden=true;if(el('matchEnd').hidden)focusBattlefield();else el('changeDeck').focus({preventScroll:true});}
el('deckCancel').onclick=closeDeck;el('deckDialog').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeDeck();}else if(e.key==='Tab'){const focusable=Array.from(el('deckDialog').querySelectorAll<HTMLElement>('button:not(:disabled),select,[tabindex="0"]')).filter(n=>n.getClientRects().length);const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
el('deckSlots').onclick=e=>{const b=(e.target as Element).closest<HTMLButtonElement>('[data-remove]');if(!b)return;draft=draft.filter(c=>c.id!==b.dataset.remove);el<HTMLSelectElement>('deckQuick').value='';drawDeck();el('deckChoices').querySelector<HTMLButtonElement>('[data-unit="'+b.dataset.remove+'"]')?.focus({preventScroll:true});};
el('deckChoices').onclick=e=>{const b=(e.target as Element).closest<HTMLButtonElement>('[data-unit]');if(!b||b.disabled)return;const card=unitCatalog.find(c=>c.id===b.dataset.unit);if(!card)return;draft=draft.includes(card)?draft.filter(c=>c!==card):draft.length<5?[...draft,card]:draft;el<HTMLSelectElement>('deckQuick').value='';drawDeck();};
el<HTMLSelectElement>('deckQuick').onchange=e=>{const key=(e.target as HTMLSelectElement).value;if(Object.prototype.hasOwnProperty.call(PRESETS,key)){draft=[...PRESETS[key as Preset]];drawDeck();}};
el<HTMLSelectElement>('opponentDeck').onchange=e=>{draftOpponent=(e.target as HTMLSelectElement).value;};
function deployDeck(cards:readonly Card[],opponent:string,direct=false,replayEnemy?:readonly Card[]){if(life||campaignF0||prepLoadout)return;const selected=parseDeck(ids(cards));if(!selected||!isOpponentMode(opponent))return;applyDeck(selected);opponentMode=opponent;if(!playable||scope.runtime||route.pathname.endsWith('/game.html'))saveBattleSetup({cards:activeDeck,opponent:opponentMode});enemyDeck=replayEnemy??rivalDeck(activeDeck,opponentMode);enterMode('match');if(!playable||direct&&scope.departureLink)beginLiveSortie(direct);}
el('deckLaunch').onclick=()=>deployDeck(draft,draftOpponent);
el<HTMLSelectElement>('deckPreset').onchange=e=>{if(session!=='playground')return;const key=(e.target as HTMLSelectElement).value;if(!Object.prototype.hasOwnProperty.call(PRESETS,key)){openDeck();return;}applyDeck(PRESETS[key as Preset]);reset();el('notice').textContent='Next battle: '+activeDeck.map(c=>c.icon).join(' / ');};
applyDeck(activeDeck);
cardButtons.forEach((b,i)=>{if(life||campaignF0)b.disabled=true;b.onclick=()=>{if(!campaignF0)army.toggleAuto(activeDeck[i]);b.blur();};});
let choiceMode:'closed'|'offers'|'build'='closed',choiceKey='',firstOfferShown=false;
// Only opening the choice panel in a match stops the simulation. Leave
// offers pending, practice, and already-fired weapons alone.
let upgradePaused=false;
const heldForUpgrade=new Set<HTMLElement>();
function pauseForUpgrade(open:boolean){
 if(open===upgradePaused)return;
 upgradePaused=open;life?.radio?.pause(open,'upgrade');
 game.dataset.upgradePaused=String(open);
 if(open){
  releaseControls();battleAudio.flight(0,false,0);comms?.stop();
  for(const n of game.children)if(n instanceof HTMLElement&&!n.inert&&n.id!=='heroChoices'){
   n.inert=true;heldForUpgrade.add(n);
  }
 }else{
  for(const n of heldForUpgrade)n.inert=false;
  heldForUpgrade.clear();
  focusBattlefield();
 }
}
function choose(id:UpgradeId){
 const c=hero.choose(id);if(!c)return;
 if(id==='armor'){const next=applyArmorUpgrade(combat.hp,combat.maxHp,match.respawn>0);combat.maxHp=next.maxHp;combat.hp=next.hp;}
 if(id==='cargo')army.capacity++;combat.fx.pulse(new T.Vector3(pilot.x,0,pilot.z),c.branch==='assault'?0xffbd72:c.branch==='logistics'?0x8ce8bd:0x9ccaff,5);
 choiceMode='closed';choiceKey='';el('heroChoices').hidden=true;padClearSelection(el('heroChoices'));focusBattlefield();army.message='Hero upgrade: '+c.name;renderHero();
}
function toggleChoices(){if(session!=='match'||match.outcome!=='playing'||!hero.offers.length)return;choiceMode=choiceMode==='offers'?'closed':'offers';choiceKey='';renderHero();}
function activate(){
 if(session!=='match'||match.outcome!=='playing'||!hero.active||hero.cooldown>0||combat.hp<=0)return;
 const id=hero.active.id;
 if(id==='repair'){
  const allies=army.units.filter(u=>u.hp>0&&Math.hypot(u.root.position.x-pilot.x,u.root.position.z-pilot.z)<12&&u.hp<u.card.hp);
  if(combat.hp>=combat.maxHp&&!allies.length){army.message='Nano Repair: no damage to repair.';return;}
  combat.hp=Math.min(combat.maxHp,combat.hp+30);for(const u of allies)u.hp=Math.min(u.card.hp,u.hp+25);hero.cooldown=20;
 }else if(id==='reinforce'){
  if(!army.reinforceAt(pilot.x,pilot.z)){army.message='Emergency Squad: need open ground and free army capacity.';return;}hero.cooldown=24;
 }
 army.message=hero.active.name+' activated.';
}
function renderBuildTrack(){
 const track=el('heroBuildTrack'),key=hero.chosen.map(c=>c.id).join(',');if(track.dataset.build===key&&track.childElementCount)return;
 track.dataset.build=key;track.replaceChildren();
 for(let i=0;i<milestones.length;i++){const c=hero.chosen[i],pip=document.createElement('span');pip.className='build-pip';pip.dataset.branch=c?.branch??'empty';pip.title=c?c.name+' · '+c.branch+' — '+c.desc:'Upgrade slot '+(i+1);pip.setAttribute('aria-hidden','true');if(c&&i===hero.chosen.length-1)pip.dataset.latest='true';track.append(pip);}
 track.setAttribute('aria-label','Build: '+(hero.chosen.length?hero.chosen.map(c=>c.name+' ('+c.branch+')').join(', '):'No upgrades yet'));
}
function renderHero(){
 renderBuildTrack();
 el('heroLevel').textContent='LV. '+hero.level;el('heroLevel').dataset.level=String(hero.level);updateLiveMeter(el('heroXp'),hero.progress);el('heroXpText').textContent=hero.next===null?'MAX':Math.min(Math.floor(hero.xp),hero.next)+'/'+hero.next;
 const upgrade=el<HTMLButtonElement>('upgrade');upgrade.disabled=!hero.offers.length;upgrade.querySelector('.legacyLabel')!.textContent=hero.offers.length?'▲ UPGRADE READY':hero.next===null?'MAX LEVEL':game.dataset.gamepad==='true'?'UPGRADE · X':'UPGRADE · Q';el('heroHud').classList.toggle('upgradeReady',!!hero.offers.length);
 const skill=el<HTMLButtonElement>('skill');skill.hidden=!hero.active;skill.disabled=hero.cooldown>0||combat.hp<=0;el('skillLabel').textContent=hero.active?(hero.active.id==='repair'?'REPAIR':'SQUAD'):'SKILL';const skillHUD=cooldownHUD(hero.cooldown,hero.active?.id==='repair'?20:24,combat.hp<=0);setActionState('skill',skillHUD.state,skillHUD.progress,skillHUD.text);skill.title=hero.active?.name??'Active skill';skill.setAttribute('aria-label',skill.title);el('skillIcon').querySelector('.hudIcon')!.className='hudIcon icon-'+(hero.active?.id==='repair'?'health':'skill');el('skillBadge').textContent=hero.cooldown>0?Math.ceil(hero.cooldown)+'s':'';const missile=el<HTMLButtonElement>('missile');if(!playable){missile.disabled=hero.missileCooldown>0||combat.hp<=0;el('missileLabel').textContent='MISSILE';}else renderSpecial();
 const panel=el('heroChoices');panel.hidden=choiceMode==='closed';
 pauseForUpgrade(session==='match'&&choiceMode==='offers');
 if(panel.hidden)return;cancelSpecial();
 const cards=choiceMode==='offers'?hero.offers:hero.chosen;
 el('choiceTitle').textContent=choiceMode==='offers'?'LEVEL UP · CHOOSE ONE':'YOUR BUILD';
 const key=choiceMode+cards.map(c=>c.id).join(',');panel.dataset.mode=choiceMode;if(key===choiceKey)return;choiceKey=key;
 el('choiceCards').innerHTML=cards.map(c=>'<'+(choiceMode==='offers'?'button':'div')+' class="heroCard" data-upgrade="'+c.id+'" data-branch="'+c.branch+'" title="'+c.desc+'"><small>'+c.branch+' · '+c.kind+'</small>'+cardArt(c.id)+'<strong>'+c.name+'</strong><span class="abilityDesc">'+c.desc+'</span></'+(choiceMode==='offers'?'button':'div')+'>').join('');
 if(choiceMode==='offers')el('choiceCards').querySelectorAll<HTMLButtonElement>('button').forEach(b=>{let started=0;let expanded=false;b.addEventListener('pointerdown',()=>{started=performance.now();expanded=false;});b.addEventListener('pointerup',()=>{if(started&&performance.now()-started>350){expanded=true;b.classList.toggle('showDesc');}started=0;});b.addEventListener('pointercancel',()=>{started=0;});b.oncontextmenu=e=>{e.preventDefault();expanded=true;b.classList.add('showDesc');};b.onclick=()=>{if(expanded){expanded=false;return;}choose(b.dataset.upgrade as UpgradeId);};});
}
el('upgrade').onclick=()=>{toggleChoices();el('upgrade').blur();};el('skill').onclick=()=>{activate();el('skill').blur();};el('closeChoices').onclick=()=>{choiceMode='closed';renderHero();};el('heroDebug').onclick=()=>{if(session!=='playground'||prepLoadout)return;hero.grantDebug();setPanel(false);choiceMode='offers';firstOfferShown=true;choiceKey='';renderHero();};
function setPanel(open:boolean){
 if(open)comms?.stop();
 const formal=game.dataset.productionMatch==='true',wasPaused=game.dataset.missionPaused==='true',paused=(formal||!!campaignF0)&&open;
 if(open)clearInput();el('panel').hidden=!open;el('lab').setAttribute('aria-expanded',String(open));el('missionConfirm').hidden=true;
 if(paused||wasPaused){game.dataset.missionPaused=String(paused);life?.radio?.pause(paused,'menu');el('missionBackdrop').hidden=!paused;for(const n of Array.from(game.children))if(n instanceof HTMLElement&&n.id!=='panel'&&n.id!=='missionBackdrop')n.inert=paused;
  if(paused){el('panel').setAttribute('role','dialog');el('panel').setAttribute('aria-modal','true');el('panel').setAttribute('aria-labelledby','panelTitle');battleAudio.flight(0,false,0);el<HTMLDetailsElement>('lab-settings').open=false;el('panel').scrollTop=0;}
  else{el('panel').removeAttribute('role');el('panel').removeAttribute('aria-modal');el('panel').removeAttribute('aria-labelledby');}
 }
 if(open){updateFullscreen();f0Render();el(campaignF0?'f0-resume':paused?'missionResume':'close').focus({preventScroll:true});}else{focusBattlefield();if(campaignF0&&wasPaused&&session==='match'&&!f0Probe!.has('field-entry')){syncSortieMix();liveSortie.startFieldMusic();}}
}
type FullscreenDoc=Document&{webkitFullscreenElement?:Element|null;webkitExitFullscreen?:()=>void|Promise<void>;webkitFullscreenEnabled?:boolean};
type FullscreenRoot=HTMLElement&{webkitRequestFullscreen?:()=>void|Promise<void>};
const fsDoc=document as FullscreenDoc,fsRoot=document.documentElement as FullscreenRoot;
function isFullscreen(){return !!(document.fullscreenElement||fsDoc.webkitFullscreenElement);}
function isStandalone(){return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches&&!isFullscreen()||!!(navigator as Navigator&{standalone?:boolean}).standalone;}
let autoImmersive=true,autoAttempted=false,immersivePending=false;try{autoImmersive=localStorage.getItem('skyfront.autoImmersive')!=='false';}catch{}
const autoImmersiveInput=el<HTMLInputElement>('autoImmersive');autoImmersiveInput.checked=autoImmersive;autoImmersiveInput.onchange=()=>{autoImmersive=autoImmersiveInput.checked;autoAttempted=false;try{localStorage.setItem('skyfront.autoImmersive',String(autoImmersive));}catch{}};
function immersiveHost():ImmersiveHost{const o=screen.orientation as ScreenOrientation&{lock?:(v:string)=>Promise<void>};return {standalone:isStandalone,fullscreen:isFullscreen,requestFullscreen:typeof fsRoot.requestFullscreen==='function'&&document.fullscreenEnabled?()=>fsRoot.requestFullscreen():typeof fsRoot.webkitRequestFullscreen==='function'&&fsDoc.webkitFullscreenEnabled!==false?()=>fsRoot.webkitRequestFullscreen!():undefined,lockLandscape:typeof o?.lock==='function'?()=>o.lock!('landscape'):undefined};}
async function launchImmersive(full:boolean){if(immersivePending)return;immersivePending=true;try{const result=await enterImmersive(immersiveHost(),full);updateLayout();updateFullscreen();el('fullscreenStatus').textContent=immersiveMessage(result,!virtualLandscape);}finally{immersivePending=false;}}
function updateFullscreen(){
 const standalone=isStandalone();el('fullscreen').textContent=standalone?'Landscape mode':isFullscreen()?'⛶ Exit fullscreen':'⛶ Fullscreen / landscape';
 el('installHelp').hidden=false;el('installHelp').textContent=standalone?'Home-screen mode may reserve extra system space on iOS. For maximum play area, open Skyfront in Safari and choose Hide Toolbar.':'iPhone: Safari → Page Menu → Hide Toolbar (if available) for the largest play area. Home Screen Web App remains optional. Keep system rotation lock on if preferred.';
 el('fullscreenStatus').textContent=virtualLandscape?'Virtual landscape active · system rotation lock can stay on.':isFullscreen()?'Fullscreen active.':standalone?'Home-screen app mode.':(typeof fsRoot.requestFullscreen==='function'&&document.fullscreenEnabled||typeof fsRoot.webkitRequestFullscreen==='function'&&fsDoc.webkitFullscreenEnabled!==false)?'Enter fullscreen if supported by this browser.':'Browser fullscreen unavailable. On iPhone Safari use the page menu → Hide Toolbar (if available).';
}
el('fullscreen').onclick=async()=>{try{if(isFullscreen()&&!isStandalone()){if(document.exitFullscreen)await document.exitFullscreen();else if(fsDoc.webkitExitFullscreen)await fsDoc.webkitExitFullscreen();updateFullscreen();updateLayout();}else{await launchImmersive(true);if(isFullscreen()||isStandalone())setPanel(false);}}catch{el('fullscreenStatus').textContent='Fullscreen unavailable. On iPhone Safari try Hide Toolbar.';}};
scope.events(document).addEventListener('fullscreenchange',()=>{updateFullscreen();updateLayout();});scope.events(document).addEventListener('webkitfullscreenchange',()=>{updateFullscreen();updateLayout();});updateFullscreen();if(isStandalone()&&game.dataset.layout==='touch')void launchImmersive(false);
el('lab').onclick=()=>setPanel(el('panel').hidden);el('close').onclick=()=>setPanel(false);
 el('missionResume').onclick=()=>setPanel(false);
 el('returnTitle').onclick=e=>{if(simRequested&&session==='playground'){e.preventDefault();transitionTo(simulatorReturn());return;}if(game.dataset.productionMatch!=='true')return;e.preventDefault();el('missionConfirm').hidden=false;el('missionStay').focus({preventScroll:true});};
 el('missionStay').onclick=()=>{el('missionConfirm').hidden=true;el('returnTitle').focus({preventScroll:true});};
 el('missionLeave').onclick=()=>life?life.exit():transitionTo(prepLoadout?simulatorReturn():'./hangar.html');
 scope.events(window).addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.key==='Escape'&&game.dataset.productionMatch==='true'&&!liveSortie.active&&match.outcome==='playing'&&el('deckDialog').hidden&&el('heroChoices').hidden){e.preventDefault();if(!el('missionConfirm').hidden){el('missionConfirm').hidden=true;el('returnTitle').focus({preventScroll:true});}else setPanel(el('panel').hidden);}});
 el('panel').addEventListener('keydown',e=>{if(e.key!=='Tab'||game.dataset.missionPaused!=='true')return;const nodes=Array.from(el('panel').querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select,summary')).filter(n=>n.getClientRects().length>0&&!n.closest('[hidden]'));const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}});el('labStart').onclick=()=>{if(session==='playground'&&simRequested)openDeck();else el('startBattle').click();};el('labReset').onclick=()=>{reset();setPanel(true);};el('labTargets').onclick=()=>{if(session==='playground'){placeTargets();setPanel(false);}};
const settings:{key:keyof Config;label:string;min:number;max:number;step:number}[]=[{key:'speed',label:'Max speed',min:4,max:35,step:1},{key:'acceleration',label:'Response',min:1,max:20,step:1},{key:'altitude',label:'Flight height',min:2,max:12,step:.5},{key:'zoom',label:'Camera zoom',min:.7,max:1.6,step:.05},{key:'mechSpeed',label:'Mech speed',min:3,max:14,step:.5},{key:'damage',label:'Shot damage',min:3,max:20,step:1},{key:'range',label:'Attack range',min:5,max:20,step:1}];
function renderSettings(){el('settings').innerHTML=settings.map(s=>`<label class="setting"><span>${s.label}<b id="val-${s.key}">${config[s.key]}</b></span><input aria-label="${s.label}" id="param-${s.key}" type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${config[s.key]}"></label>`).join('');for(const s of settings){el<HTMLInputElement>('param-'+s.key).oninput=e=>{config[s.key]=Number((e.target as HTMLInputElement).value);el('val-'+s.key).textContent=String(config[s.key]);if(s.key==='zoom')updateCameraFrustum();};}}
renderSettings();
el<HTMLInputElement>('soundEnabled').onchange=()=>{battleAudio.setEnabled(el<HTMLInputElement>('soundEnabled').checked);syncSortieMix();};el<HTMLInputElement>('soundVolume').oninput=()=>{battleAudio.setVolume(Number(el<HTMLInputElement>('soundVolume').value)/100);syncSortieMix();};
el('soundTest').onclick=()=>{const enabled=el<HTMLInputElement>('soundEnabled'),volume=el<HTMLInputElement>('soundVolume');enabled.checked=true;battleAudio.setEnabled(true);if(Number(volume.value)<20){volume.value='85';battleAudio.setVolume(.85);}el('soundStatus').textContent='Starting audio…';void battleAudio.test().then(ok=>{el('soundStatus').textContent=ok?'Audio running · two-tone test played':battleAudio.status;});};
el<HTMLSelectElement>('transformSlot').onchange=e=>{battleAudio.transformSlot=(e.target as HTMLSelectElement).value as TransformSlot;};
el('transformPreview').onclick=()=>{el<HTMLInputElement>('soundEnabled').checked=true;battleAudio.setEnabled(true);void battleAudio.preview('transform').then(ok=>{el('soundStatus').textContent=ok?'Transformation · '+battleAudio.transformSlot:battleAudio.status;});};
el('soundPreview').onclick=()=>{el<HTMLInputElement>('soundEnabled').checked=true;battleAudio.setEnabled(true);const kind=el<HTMLSelectElement>('soundKind').value as Sound|'flight';void battleAudio.preview(kind).then(ok=>{el('soundStatus').textContent=ok?'Audition: '+kind:battleAudio.status;});};
const bladeSlot=el<HTMLSelectElement>('bladeSlot'),bladeStatus=el('bladeStatus');
function refreshBladeLab(){
 const slot=battleAudio.bladeCandidates.selected,original=slot==='baseline';for(const id of ['bladeSwing','bladeContact','bladeClear'])el<HTMLInputElement>(id).disabled=original;
 bladeStatus.textContent=original?'Original active · no replacement':slot+' · swing: '+battleAudio.bladeLabel(slot,'slash')+' · contact: '+battleAudio.bladeLabel(slot,'saber');
}
bladeSlot.onchange=()=>{battleAudio.bladeCandidates.selected=bladeSlot.value as BladeSlot|'baseline';refreshBladeLab();};
for(const [id,event] of [['bladeSwing','slash'],['bladeContact','saber']] as const){const input=el<HTMLInputElement>(id);input.onchange=async()=>{const file=input.files?.[0],slot=battleAudio.bladeCandidates.selected;input.value='';if(!file||slot==='baseline')return;el<HTMLInputElement>('soundEnabled').checked=true;battleAudio.setEnabled(true);bladeStatus.textContent='Decoding '+file.name+'…';try{await battleAudio.importBlade(slot,event,file);refreshBladeLab();}catch(e){bladeStatus.textContent='Import failed: '+(e instanceof Error?e.message:'Unsupported file');}};}
for(const [id,event] of [['bladePreviewSwing','slash'],['bladePreviewContact','saber']] as const)el(id).onclick=()=>{el<HTMLInputElement>('soundEnabled').checked=true;battleAudio.setEnabled(true);void battleAudio.preview(event).then(ok=>{if(!ok)bladeStatus.textContent=battleAudio.status;});};
el('bladeClear').onclick=()=>{const slot=battleAudio.bladeCandidates.selected;if(slot!=='baseline')battleAudio.bladeCandidates.clear(slot);refreshBladeLab();};refreshBladeLab();
let soundClock=0;
function spawn(distance=7){if(combat.enemies.length>=20){el('notice').textContent='Target limit reached (20).';return;}combat.spawn(T.MathUtils.clamp(pilot.x+Math.sin(pilot.heading)*distance,-LIMIT_X+1,LIMIT_X-1),T.MathUtils.clamp(pilot.z+Math.cos(pilot.heading)*distance,-LIMIT_Z+1,LIMIT_Z-1));el('notice').textContent='Training targets: '+combat.enemies.length;}
el('salvoDebug').onclick=()=>{if(session!=='playground')return;setPanel(false);const targets=[...combat.enemies].filter(e=>Math.hypot(e.root.position.x-pilot.x,e.root.position.z-pilot.z)<18).slice(0,3);if(!targets.length){el('notice').textContent='Spawn a nearby target first.';setPanel(true);return;}combat.salvo(new T.Vector3(pilot.x,Math.max(2,cityFlightHeight(pilot.x,pilot.z,config.altitude)*(1-form)),pilot.z),pilot.heading,targets,()=>new T.Vector3(pilot.x,Math.max(2,cityFlightHeight(pilot.x,pilot.z,config.altitude)*(1-form)),pilot.z));};el('spawn').onclick=()=>{if(session==='playground')spawn();};el('spawnClose').onclick=()=>{if(session==='playground'){spawn(2.8);setPanel(false);}};el('armyLineup').onclick=armyLineup;el('airTarget').onclick=()=>{if(session!=='playground')return;for(const d of [8,6,4]){const x=pilot.x+Math.sin(pilot.heading)*d,z=pilot.z+Math.cos(pilot.heading)*d;if(walkable(x,z)&&combat.spawnUnit(helicopter,x,z,nearestLane(z))){el('practiceNotice').textContent='AIR TARGET · face target in flight';setPanel(false);return;}}el('notice').textContent='Move to open terrain to spawn an air target.';};el('cityStrike').onclick=()=>{if(session!=='playground')return;const b=city?.closest(pilot.x,pilot.z);if(!b)return;const origin=()=>new T.Vector3(pilot.x,Math.max(2,cityFlightHeight(pilot.x,pilot.z,config.altitude)*(1-form)),pilot.z);const pos=new T.Vector3(b.s.x,b.s.floors*.7,b.s.z);combat.fx.salvo(origin(),pilot.heading,[{position:()=>pos.clone(),alive:()=>b.hp>0,hit:()=>{}}],false,origin);if(!map)toggleMap();setPanel(false);};el('firepowerDemo').onclick=()=>{if(session!=='playground')return;const x=T.MathUtils.clamp(pilot.x,-42,42),z=T.MathUtils.clamp(pilot.z,-27,27);for(let i=0;i<5;i++){const a=new T.Vector3(x-7,1.4,z-5+i*2.4),b=new T.Vector3(x+7,1.1,z-4+i*2);combat.fx.shot(a,b,false,i%2?'shell':'bullet');combat.fx.shot(b,a,true,i%2?'artillery':'aa');}setPanel(false);};el('cityRestore').onclick=()=>{if(session==='playground'){city?.reset();if(ground&&!walkable(pilot.x,pilot.z)){const p=safeStep(pilot.x,pilot.z,0,0);pilot.x=p.x;pilot.z=p.z;}for(const e of combat.enemies)if(!walkable(e.root.position.x,e.root.position.z)){const p=safeStep(e.root.position.x,e.root.position.z,0,0);e.root.position.x=p.x;e.root.position.z=p.z;}}};el('clear').onclick=()=>{if(session!=='playground')return;combat.clear();el('notice').textContent='Targets cleared.';};
el('trajectoryDemo').onclick=()=>{if(session!=='playground')return;const kind=el<HTMLSelectElement>('trajectoryKind').value as WeaponId|'guidedMissile';const x=T.MathUtils.clamp(pilot.x,-42,42),z=T.MathUtils.clamp(pilot.z,-28,28);const a=new T.Vector3(x-6,1.6,z),b=new T.Vector3(x+6,1.1,z);if(kind==='guidedMissile'){combat.fx.salvo(a,Math.PI/2,[{position:()=>b.clone(),alive:()=>true,hit:()=>{}}],false,()=>a.clone(),true);}else{const p=weapons[kind];combat.fx.shot(a,b,false,p.visual,p.sound,kind,true);}setPanel(false);el('practiceNotice').textContent='LAB trajectory · '+kind;};
el('formationDemo').onclick=()=>{if(playable||session!=='playground')return;enemyDeck=[...activeDeck];enterMode('match');for(const lane of [-28,0,28])for(const [i,card] of deck.entries()){const x=6+(card.id==='artillery'?2:0),z=lane+(i-2)*1.35;if(walkable(-x,z))army.spawnFormationUnit(card,-x,z,lane);if(walkable(x,z))combat.spawnUnit(card,x,z,lane);}toggleMap();el('notice').textContent='LAB combined arms skirmish · seeded units';};
el('restore').onclick=()=>{Object.assign(config,session==='match'?battleDefaults:labDefaults);renderSettings();updateCameraFrustum();el('notice').textContent='Live parameters reset.';};
el('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='skyfront-flight.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);el('notice').textContent='Configuration exported.';};
el<HTMLInputElement>('grid').onchange=e=>{grid.visible=(e.target as HTMLInputElement).checked;};
el<HTMLInputElement>('showRanges').onchange=e=>{const show=(e.target as HTMLInputElement).checked;scene.traverse(o=>{if(o.name==='debug-range')o.visible=show;});};
let last=performance.now(),fpsT=0,frames=0,tilt=0,previousVisualHeading=pilot.heading,heroHudClock=0,telemetryClock=0,worstFrame=0;
// The simulation is frozen during entry: reuse static shadow depth maps,
// warm at the actual dive resolution before reveal, and restore normal settings.
function prepareEntryQuality(){
 if(entryQuality)return;entryQuality=true;entryShadowAuto=renderer.shadowMap.autoUpdate;
 // Keep one stable framebuffer resolution from preparation through the match.
 renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;
 entryFrames=[];entryCpu=[];entryCalls=[];entryTriangles=[];entryLast=0;entryHandoffSize='';entryResizePending=false;entryResizeCount=0;delete game.dataset.sortieResizeDeferred;
}
function restoreEntryQuality(){
 if(!entryQuality)return;entryQuality=false;renderer.shadowMap.autoUpdate=entryShadowAuto;renderer.shadowMap.needsUpdate=true;

}
function finishEntryMetrics(){
 const stat=(a:number[],q:number)=>{if(!a.length)return 0;const sorted=[...a].sort((x,y)=>x-y);return Math.round(sorted[Math.floor((sorted.length-1)*q)]*10)/10;};
 game.dataset.sortiePerf=JSON.stringify({frames:entryFrames.length,frameP50:stat(entryFrames,.5),frameP95:stat(entryFrames,.95),renderCpuP95:stat(entryCpu,.95),maxFrame:Math.round(Math.max(0,...entryFrames)),drawCallsP50:stat(entryCalls,.5),trianglesP50:stat(entryTriangles,.5),pixelRatio:renderer.getPixelRatio(),bufferBefore:entryHandoffSize,bufferAfter:renderer.domElement.width+'x'+renderer.domElement.height,mobile:matchMedia('(pointer:coarse)').matches,deferredResizes:entryResizeCount});
}
function syncSortieMix(){const enabled=el<HTMLInputElement>('soundEnabled').checked,volume=Number(el<HTMLInputElement>('soundVolume').value)/100;liveSortie.setMix(enabled,volume,commsDucking?.55:1);comms?.setMix(enabled,volume);
 life?.radio?.setMix(enabled?volume:0,active=>{
  commsDucking=active;liveSortie.setMix(enabled,volume,active?.55:1);
 });
}
function beginLiveSortie(direct=false){clearInput();battleAudio.stopPreview();battleAudio.flight(0,false,0);syncSortieMix();entryWarm=false;prepareEntryQuality();battleBoundary.update(0,0,false);delete game.dataset.sortiePerf;liveSortie.begin(direct,direct?scope.departureLink:undefined);if(direct)scope.departureLink=undefined;if(!life?.valley&&!entryScenery){entryScenery=createEntryScenery();scene.add(entryScenery);}if(!entryWake)entryWake=new LiveEntryWake(scene);if(entryScenery)entryScenery.visible=true;for(const n of Array.from(game.children))if(n instanceof HTMLElement&&n.id!=='viewport'&&n!==liveSortie.root)n.inert=true;}
function drawLiveEntry(t:number,now:number,dt=0){
 renderer.getSize(viewportSize);const aspect=viewportSize.x/Math.max(1,viewportSize.y),targetHalf=frustumTarget(),altitude=cityFlightHeight(pilot.x,pilot.z,config.altitude);
 const valley=life?.valley;
 const p=valley?valleyEntry(t,pilot,altitude,targetHalf,valley.frame(pilot.x,pilot.z,targetHalf,aspect,false,life!.focus!.update(altitude,0,0)))
  :liveEntryPose(t,pilot,altitude,targetHalf,aspect,weakPerspective);
 if(valley)life!.animate(dt);
 half=p.half;perspectiveCamera.fov=p.fov;updateCameraFrustum(aspect,valley?valley.flightNear(half):.1);camera=weakPerspective?perspectiveCamera:orthoCamera;camera.position.set(p.camera.x,p.camera.y,p.camera.z);camera.lookAt(p.camera.cx,p.camera.ty,p.camera.cz);
 plane.position.set(p.x,p.y+Math.sin(now*.004)*.12*p.p*(valley?1:1-p.p),p.z);plane.rotation.set(p.pitch,p.heading,p.bank,t>=LIVE_END?'XYZ':'YXZ');poseAircraft(plane,0,p.speed,now,false);plane.scale.setScalar(1);
 if(playable){
  mech.root.rotation.y=p.heading;
  syncPlayable(0,0,0,null,{fire:0,spin:0,recoil:0,speed:p.speed,now,engine:false});
  // Keep the centre of the folded aircraft on the sampled curve while
  // pitching and banking. At level flight this equals the gameplay pose.
  playable.root.position.copy(plane.position);
  playable.root.translateY(-3.32);
 }
 showForm(0,true);marker.visible=tether.visible=false;
 if(entryScenery)entryScenery.visible=t<LIVE_END;entryWake?.update(t,camera,at=>(valley?valleyFlight:entryFlightPose)(at,pilot,altitude),LIVE_REVEAL,LIVE_END,!!playable);battleBoundary.update(pilot.x,pilot.z,!valley&&t>=LIVE_END);const renderStart=performance.now();renderer.render(scene,camera);if(entryQuality){renderer.shadowMap.autoUpdate=false;if(entryWarm&&t>LIVE_REVEAL&&t<LIVE_END){entryCpu.push(performance.now()-renderStart);entryCalls.push(renderer.info.render.calls);entryTriangles.push(renderer.info.render.triangles);entryHandoffSize=renderer.domElement.width+'x'+renderer.domElement.height;if(entryLast>0)entryFrames.push(now-entryLast);entryLast=now;}}
 game.style.setProperty('--sortie-hud',String(p.hud));game.dataset.sortieElapsed=match.elapsed.toFixed(3);game.dataset.sortieCamera=p.p.toFixed(4);game.dataset.sortieAltitude=p.y.toFixed(2);game.dataset.sortieFov=p.fov.toFixed(2);game.dataset.sortiePitch=p.pitch.toFixed(3);game.dataset.sortieBank=p.bank.toFixed(3);
}
function finishLiveSortie(now:number){
 restoreEntryQuality();drawLiveEntry(LIVE_END,now);finishEntryMetrics();if(entryResizePending){entryResizePending=false;resize();drawLiveEntry(LIVE_END,now);}liveSortie.finish();comms?.stop();if(entryScenery)entryScenery.visible=false;
 for(const n of Array.from(game.children))if(n instanceof HTMLElement&&n.id!=='viewport'&&n!==liveSortie.root)n.inert=false;
 clearInput();presentation.reset(pilot);camX=pilot.x;camZ=pilot.z;half=frustumTarget();previousVisualHeading=pilot.heading;tilt=0;acc=0;telemetryClock=0;last=now;focusBattlefield();
}
function positionFollowCamera(cx:number,cz:number){
 if(camera===perspectiveCamera){const d=half/Math.tan(T.MathUtils.degToRad(11)),pitch=T.MathUtils.degToRad(campaignF0?f0Pitch:50);camera.position.set(cx,d*Math.sin(pitch),cz+d*Math.cos(pitch));}
 else camera.position.set(cx,65,cz+48);
 camera.lookAt(cx,0,cz);
}
const simBuildOverlay=document.createElement('section');simBuildOverlay.id='sim-build';simBuildOverlay.hidden=true;simBuildOverlay.setAttribute('aria-label','VR training initialization');simBuildOverlay.innerHTML='<div class="sim-build-id"><i></i><span>SKYFRONT / SIM SYSTEM</span><b>VR SPACE // 01</b></div><div class="sim-build-status"><small>VIRTUAL TRAINING ENVIRONMENT</small><strong id="sim-build-label">ESTABLISHING LINK</strong><div class="sim-build-meter"><i></i></div><span id="sim-build-percent">000%</span></div>';
game.append(simBuildOverlay);
const simBuildInert=new Map<HTMLElement,boolean>();
const simReduce=matchMedia('(prefers-reduced-motion: reduce)');
function beginSimulatorBuild(){
 if(!simulator||simReduce.matches){game.dataset.simBuild='ready';return;}
 simBuilding=true;simBuildTime=0;simBuildLast=0;simBuildPhase='';simBuildStarted=false;game.dataset.simBuild='link';
 game.style.setProperty('--sim-hud','0');simBuildOverlay.hidden=false;simBuildOverlay.style.opacity='1';clearInput();acc=0;
 for(const n of Array.from(game.children))if(n instanceof HTMLElement&&n!==simBuildOverlay&&n.id!=='viewport'){simBuildInert.set(n,n.inert);n.inert=true;}
 renderer.domElement.inert=true;simulator.build(0);plane.visible=false;for(const e of combat.enemies)e.root.visible=false;for(const u of army.units)u.root.visible=false;
}
function finishSimulatorBuild(){
 if(!simBuilding)return;simBuilding=false;simulator?.build(SIM_BUILD_SECONDS);simulator?.syncCity(city!.buildings);
 showForm(0,combat.hp>0);for(const e of combat.enemies)e.root.visible=e.hp>0;for(const u of army.units)u.root.visible=u.hp>0;
 simBuildOverlay.hidden=true;for(const [n,prior] of simBuildInert)n.inert=prior;simBuildInert.clear();renderer.domElement.inert=false;
 game.dataset.simBuild='ready';game.style.removeProperty('--sim-hud');clearInput();acc=0;presentation.reset(pilot);last=performance.now();focusBattlefield();
}
function drawSimulatorBuild(now:number){
 if(document.hidden){simBuildLast=0;return;}
 if(simReduce.matches)simBuildTime=SIM_BUILD_SECONDS;
 else if(simBuildLast)simBuildTime=Math.min(SIM_BUILD_SECONDS,simBuildTime+Math.min(.12,Math.max(0,(now-simBuildLast)/1000)));
 simBuildLast=now;
 const aspect=el('viewport').clientWidth/Math.max(1,el('viewport').clientHeight),altitude=cityFlightHeight(pilot.x,pilot.z,config.altitude);
 half=frustumTarget();updateCameraFrustum(aspect);camera=weakPerspective?perspectiveCamera:orthoCamera;
 const bx=Math.max(0,FIELD_X-half*aspect*.78),bz=Math.max(0,FIELD_Z-half*1.12);
 positionFollowCamera(T.MathUtils.clamp(pilot.x,-bx,bx),T.MathUtils.clamp(pilot.z,-bz,bz));
 const f=simulator!.build(simBuildTime,altitude);
 plane.position.set(pilot.x,altitude,pilot.z);plane.rotation.set(0,pilot.heading,0);poseAircraft(plane,0,0,now,false);showForm(0,f.frame);
 for(const e of combat.enemies)e.root.visible=f.targets;for(const u of army.units)u.root.visible=f.targets;
 marker.visible=tether.visible=false;
 game.style.setProperty('--sim-hud',String(f.hud));simBuildOverlay.style.setProperty('--sim-progress',String(simBuildTime/SIM_BUILD_SECONDS));
 simBuildOverlay.style.opacity=String(1-f.hud);
 if(f.phase!==simBuildPhase){simBuildPhase=f.phase;game.dataset.simBuild=f.phase;const labels:Record<string,string>={link:'ESTABLISHING LINK',grid:'GENERATING GRID',structure:'ASSEMBLING SPACE',materialize:'REGISTERING FRAME',sync:'SYSTEMS SYNCHRONIZED',ready:'TRAINING READY'};simBuildOverlay.querySelector('#sim-build-label')!.textContent=labels[f.phase];
  if(f.phase==='grid'||f.phase==='sync')battleAudio.play(f.phase==='grid'?'missileScan':'missileFull',pilot,.32);
 }
 simBuildOverlay.querySelector('#sim-build-percent')!.textContent=String(Math.floor(simBuildTime/SIM_BUILD_SECONDS*100)).padStart(3,'0')+'%';
 renderer.render(scene,camera);
 if(!simBuildStarted){simBuildStarted=true;revealScene();}
 if(simBuildTime>=SIM_BUILD_SECONDS)finishSimulatorBuild();
}

 const keyboardHints=new Map(Array.from(game.querySelectorAll<HTMLElement>('.actions [data-key]'),b=>[b,b.dataset.key??'']));
 const actionPadLabels:Record<string,string>={load:padLabels.load,drop:padLabels.drop,missile:padLabels.missile,practiceSalvo:padLabels.missile,transform:padLabels.transform};
 for(const [id,key] of Object.entries(actionPadLabels))actionPadBadge(el(id),key);
 const defaultHint=el('desktopHint').innerHTML;
 function padHud(active:boolean){
  if((game.dataset.gamepad==='true')===active)return;
  game.dataset.gamepad=String(active);el('padChoiceHelp').hidden=!active;if(!active)padClearSelection(game);
  const labels:Record<string,string>={load:padLabels.load,drop:padLabels.drop,missile:padLabels.missile,practiceSalvo:padLabels.missile,transform:padLabels.transform};
  for(const [b,key] of keyboardHints)b.dataset.key=active?(labels[b.id]??''):key;
  el('desktopHint').innerHTML=active?'<span class="pad-help"><span>LS MOVE</span><span class="pad-help-item"><span class="pad-key" data-pad-key="LB">LB</span><span>TRANSFORM</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="RT">RT</span><span>HOLD / RELEASE</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="B">B</span><span>LOAD</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="A">A</span><span>DROP</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="Y">Y</span><span>ARMY</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="X">X</span><span>UPGRADE</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="START">START</span><span>MENU</span></span></span>':defaultHint;
 }
 function cancelPad(){cancelSpecial('pad');stopPickup('pad');padMove.x=padMove.z=0;padArmy=false;game.classList.remove('pad-army');}
 scope.events(window).addEventListener('pointerdown',()=>{if(game.dataset.gamepad==='true'){padInput.reset();cancelPad();padHud(false);}});
 scope.events(window).addEventListener('keydown',()=>{if(game.dataset.gamepad==='true'){padInput.reset();cancelPad();padHud(false);}});
 let padFocused=true;
 scope.events(window).addEventListener('blur',()=>{padFocused=false;padInput.reset();cancelPad();});
 scope.events(window).addEventListener('focus',()=>{padFocused=true;padInput.reset();});
 scope.events(window).addEventListener('pointerdown',()=>{padFocused=true;});
 function pollPad(){
  const enabled=!document.hidden&&padFocused&&!simBuilding&&!liveSortie.active;
  const device=connectedPad(),p=padInput.read(device,enabled);
  const status=padStatus(device,p.ready,enabled),node=el('padStatus');if(node.textContent!==status)node.textContent=status;
  if(p.changed||!p.ready){cancelPad();if(!p.connected)padHud(false);return;}
  if(p.active)padHud(true);
  if(game.dataset.gamepad!=='true')return;
  const k=padKeys,hit=p.pressed;
  const panel=!el('panel').hidden?el('panel'):null;
  const choices=!el('heroChoices').hidden?el('heroChoices'):null;
  const dialog=!el('deckDialog').hidden?el('deckDialog'):!el('updateNotice').hidden?el('updateNotice'):!el('matchEnd').hidden?el('matchEnd'):null;
  if(hit(k.pause)&&!dialog&&!choices){cancelPad();padClearSelection(game);setPanel(!panel);if(!el('panel').hidden)padFocus(el('panel'),0);return;}
  if(panel||choices||dialog||padArmy){
   cancelSpecial('pad');stopPickup('pad');padMove.x=padMove.z=0;
   const target=choices??(panel&&!el('missionConfirm').hidden?el('missionConfirm'):panel)??dialog??el('cards');
   if(hit(k.load)||(padArmy&&hit(k.production))||(choices&&hit(k.upgrade))){
    padClearSelection(game);
    if(panel){if(!el('missionConfirm').hidden)el('missionStay').click();else setPanel(false);}
    else if(choices)el('closeChoices').click();
    else if(dialog===el('deckDialog'))closeDeck();
    else if(padArmy){padArmy=false;game.classList.remove('pad-army');focusBattlefield();}
    return;
   }
   const armyMenu=padArmy&&!panel&&!choices&&!dialog;
   const selector=armyMenu?'.unitCard':choices&&choiceMode==='offers'?'button.heroCard:not(:disabled)':undefined;
   if(!target.contains(document.activeElement)||selector&&!(document.activeElement instanceof HTMLElement&&document.activeElement.matches(selector)))padFocus(target,0,selector);
   if(hit(k.left)||hit(k.up)||p.navStep<0)padFocus(target,-1,selector);
   else if(hit(k.right)||hit(k.down)||p.navStep>0)padFocus(target,1,selector);
   else if(!target.querySelector('[data-pad-selected]'))padFocus(target,0,selector);
   if(hit(k.confirm)){if(armyMenu){const b=document.activeElement,i=cardButtons.indexOf(b as HTMLButtonElement);if(i>=0&&!life&&!campaignF0)army.toggleAuto(activeDeck[i]);}else padConfirm(target,selector);}
   return;
  }
  if(match.outcome!=='playing'||combat.hp<=0){cancelPad();return;}
  padMove.x=p.x;padMove.z=p.z;
  if(hit(k.transform))transform();
  if(hit(k.confirm))drop();
  if(hit(k.load))beginPickup('pad');
  if(p.released(k.load))stopPickup('pad');
  if(hit(k.missile))beginSpecial('pad');
  if(p.released(k.missile))releaseSpecial('pad');
  if(hit(k.upgrade)){toggleChoices();if(!el('heroChoices').hidden){cancelPad();padClearSelection(game);padFocus(el('heroChoices'),0,'button.heroCard:not(:disabled)');}}
  if(hit(k.production)&&session==='match'&&!life&&!campaignF0){cancelSpecial('pad');stopPickup('pad');padArmy=true;game.classList.add('pad-army');padMove.x=padMove.z=0;padClearSelection(game);padFocus(el('cards'),0,'.unitCard');}
 }

let reviewAim:T.Vector3|null=null;
function frame(now:number){
 if(!scope.active)return;
 if(displayLost){last=now;scope.frame(frame);return;}
 if(life?.feed?.active){
  const dt=Math.min(.08,Math.max(0,(now-last)/1000));last=now;acc=0;
  if(!document.hidden){
   const v=el('viewport');
   if(life.feed.advance(dt,v.clientWidth/Math.max(1,v.clientHeight))){
    life.animate(dt);renderer.render(scene,life.feed.camera);
   }else{
    clearInput();presentation.reset(pilot);focusBattlefield();
   }
  }
  scope.frame(frame);return;
 }
 if(life?.frozen){
  if(!document.hidden&&life.finale(Math.min(.1,(now-last)/1000),perspectiveCamera,shot=>{
   if(playable)return;
   // Only the presentation rig moves after victory. Pilot and save stay put.
   marker.visible=tether.visible=false;
   blueRings.update([],0);orangeRings.update([],0);
   plane.position.set(...shot.jet);
   plane.rotation.set(shot.pitch,shot.heading,shot.bank,'YXZ');
   poseAircraft(plane,0,shot.speed,now,false);showForm(0,true);
  }))renderer.render(scene,perspectiveCamera);
  last=now;scope.frame(frame);return;
 }
 pollPad();
 const trial=session==='playground'?mechVisual?.trial:undefined;
 if(trial?.rate===0){
  if(trial.redraw()){
   if(reviewAim&&mech.gun.visible)aimRifle(mech,reviewAim);
   renderer.render(scene,camera);
  }
  last=now;scope.frame(frame);return;
 }
 const wallDt=Math.max(0,(now-last)/1000),dt=Math.min(.08,wallDt)*(trial?.rate??(session==='playground'?mechVisual.review?.rate:undefined)??1);last=now;if(simBuilding){acc=0;drawSimulatorBuild(now);scope.frame(frame);return;}if(liveSortie.active){acc=0;if(document.hidden){scope.frame(frame);return;}const t=liveSortie.advance(now);if(t>=LIVE_END){finishLiveSortie(now);scope.frame(frame);return;}if(!entryWarm){drawLiveEntry(LIVE_REVEAL,now);entryWarm=true;}else if(t>=LIVE_REVEAL)drawLiveEntry(t,now,dt);if(t>=0){if(!liveSortie.fromDeck)comms?.sortieAt(liveSortie.actualTime(t),liveSortie.voiceClock());liveSortie.render(t);}scope.frame(frame);return;}if(session==='match'&&match.outcome!=='playing'){liveSortie.stopMusic();if(!document.hidden&&el('deckDialog').hidden&&el('panel').hidden&&!el('matchEnd').hidden){if(debrief)debrief.tick();else comms?.resultAt(now,match.outcome,match.elapsed>=MATCH_SECONDS);}else{debrief?.stop();comms?.stop();}}soundClock+=dt;if(soundClock>.5){soundClock=0;const status=el('soundStatus');if(!battleAudio.running||!status.textContent?.startsWith('Audio running · two-tone'))status.textContent=battleAudio.status;}if(upgradePaused||!el('deckDialog').hidden||game.dataset.missionPaused==='true'||match.outcome!=='playing'||document.hidden){battleAudio.stopPreview();acc=0;presentation.reset(pilot);scope.frame(frame);return;}acc+=dt;
 const view=el('viewport'),vw=view.clientWidth,vh=view.clientHeight,aspect=vw/Math.max(1,vh);
 telemetryClock-=dt;const hudRefresh=telemetryClock<=0;if(hudRefresh)telemetryClock=.05;
 let x=padMove.x+joystick.x+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 let z=padMove.z+joystick.z+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 // Opt-in, one-shot driving review. Exercise real movement, targeting
 // and hold/release. Any manual input gives control back immediately.
 if(playable&&mechVisual.review?.bastionDemo&&session==='playground'&&demoTime<5.3){
  if(x||z||!ground||!el('panel').hidden||specialInput.held&&salvoSource!=='review'){
   demoTime=Infinity;
   if(salvoSource==='review')cancelSpecial('review');
  }else if(form===1){
   const before=demoTime;
   demoTime+=dt;
   if(demoTime>=1.45&&demoTime<3.05)x=1;
   if(before<2.85&&demoTime>=2.85)spawn(12);
   if(before<4.6&&demoTime>=4.6&&specialInput.press('review'))salvoSource='review';
   if(demoTime>=5.3)releaseSpecial('review');
  }
 }
 const demo=trial?.input(dt,!!(x||z),ground,form===1);if(demo){x=demo.x;z=demo.z;}
 battleAudio.listener(pilot.x,pilot.z);if(match.respawn>0)combat.hp=0;let moving=combat.hp>0;const practice=session==='playground';
 if(!moving&&match.respawn===0){army.loseCargo();clearInput();ground=false;form=0;}
 if(match.tickRespawn(dt,moving,practice?1:hero.level)){f0Probe?.returned(match.elapsed);retreat?.reset();productionMotion?.resetContact();pilot=start();life?.focus?.reset();if(life)pilot.x=life.valley?(life.director.linked?0:life.valley.west.x):-51;presentation.reset(pilot);previousVisualHeading=pilot.heading;tilt=0;acc=0;camX=pilot.x;camZ=pilot.z;combat.restoreFullHealth();moving=true;combat.cd=0;ground=false;form=0;walk=0;groundVisualSpeed=0;el('transform').setAttribute('aria-pressed','false');renderTransformIcon();}
 respawn.hidden=combat.hp>0;
 if(!respawn.hidden){
  const remaining=(Math.ceil(match.respawn*10)/10).toFixed(1);
  if(seconds.textContent!==remaining)seconds.textContent=remaining;
  respawn.style.setProperty('--duration',String(match.respawnDuration));
  respawn.style.setProperty('--ready',String(1-match.respawn/match.respawnDuration));
 }
 const prevForm=form;form=T.MathUtils.clamp(form+(ground?1:-1)*dt/(ground||!hero.has('takeoff')?.65:.4),0,1);if(moving)battleAudio.playTransformation(prevForm,form,pilot,.9,!ground&&hero.has('takeoff')?.65/.4:1,1);
 if(f0Probe&&moving){f0Probe.mark('field-entry',match.elapsed);if(ground&&prevForm<1&&form===1)f0Probe.mark('land',match.elapsed);if(!ground&&prevForm>0&&form===0&&f0Probe.has('land'))f0Probe.mark('takeoff',match.elapsed);}
 if(moving&&ground&&prevForm<1&&form===1){combat.fx.landingDust(pilot.x,pilot.z);battleAudio.play('land',pilot,.7);}
 if(moving&&ground&&prevForm<1&&form===1&&hero.has('shock')){combat.blast(new T.Vector3(pilot.x,0,pilot.z),true);for(const e of [...combat.enemies,...(rival.ground&&rival.hp>0?[rival]:[])])if(Math.hypot(e.root.position.x-pilot.x,e.root.position.z-pilot.z)<7)combat.damageEnemy(e,18);}
 if(fullSalvo&&(!ground||form<.985||!moving)){cancelSpecial();fullSalvo.reset();}
 const salvoFiring=!!fullSalvo?.active,salvoPreparing=!!fullSalvo?.preparing;
 if(salvoPreparing&&fullSalvo){
  if(salvoSource==='mouse'){
   if(salvoMouse){
   const rect=renderer.domElement.getBoundingClientRect(),nx=(salvoMouse.x-rect.left)/Math.max(1,rect.width)*2-1,ny=1-(salvoMouse.y-rect.top)/Math.max(1,rect.height)*2;
   const ndc=virtualLandscape?new T.Vector2(-ny,nx):new T.Vector2(nx,ny);
   salvoRay.setFromCamera(ndc,camera);const hit=salvoRay.ray.intersectPlane(salvoPlane,new T.Vector3());
   if(hit&&Math.hypot(hit.x-pilot.x,hit.z-pilot.z)>.4)fullSalvo.aim(Math.atan2(hit.x-pilot.x,hit.z-pilot.z));
   }
  }else if(!salvoDrag&&Math.hypot(x,z)>.12)fullSalvo.aim(Math.atan2(x,z));
 }
 const salvoHeading=fullSalvo?.heading??pilot.heading;
 const salvoEvents=fullSalvo?.advance(dt);
 combat.bastionOverride=salvoFiring||salvoPreparing;
 const eased=form*form*(3-2*form);
 const groundMotion=trial??productionMotion;
 const mechSpeed=trial?.groundSpeed?.(config.mechSpeed)??config.mechSpeed;
 const retreatEligible=!!retreat&&!trial&&!salvoFiring&&!salvoPreparing&&moving&&ground&&form>.985&&!combat.melee.active&&combat.equipment.ready('rifle');
 const retreatTarget=retreatEligible?combat.nearest(pilot.x,pilot.z,config.range):null;
 const retreatFace=retreat?.select(pilot,moving?{x,z}:{x:0,z:0},retreatTarget?.root.position??null,retreatEligible&&!!retreatTarget&&Math.hypot(retreatTarget.root.position.x-pilot.x,retreatTarget.root.position.z-pilot.z)>combat.melee.profile.range);
 const activeSpeed=(fullSalvo?.speedScale()??1)*T.MathUtils.lerp(config.speed*(hero.has('engine')?1.2:1),retreatFace!==undefined&&retreat?Math.min(mechSpeed,retreat.speed):mechSpeed,eased);
 let moved=0,simTime=0;
 if(salvoFiring){pilot.vx=pilot.vz=0;pilot.heading=salvoHeading;}else if(salvoPreparing){const v=Math.hypot(pilot.vx,pilot.vz);if(v>activeSpeed&&v>0){pilot.vx*=activeSpeed/v;pilot.vz*=activeSpeed/v;}}
 const stepConfig={...config,speed:activeSpeed};while(acc+1e-10>=PILOT_TICK){presentation.beforeStep(pilot);const ox=pilot.x,oz=pilot.z;if(!salvoFiring){step(pilot,moving?{x,z}:{x:0,z:0},stepConfig,PILOT_TICK,salvoPreparing?salvoHeading:retreatFace,life?.valley?176:LIMIT_X,life?.valley?112:LIMIT_Z);if(life?.valley)pilot.x=Math.min(65,pilot.x);if(salvoPreparing&&Math.hypot(pilot.vx,pilot.vz)<=.12)pilot.heading+=Math.atan2(Math.sin(salvoHeading-pilot.heading),Math.cos(salvoHeading-pilot.heading))*(1-Math.exp(-12*PILOT_TICK));}if(ground||form>.35){const next=safeStep(ox,oz,pilot.x-ox,pilot.z-oz);if(Math.abs(next.x-pilot.x)>.001)pilot.vx=0;if(Math.abs(next.z-pilot.z)>.001)pilot.vz=0;pilot.x=next.x;pilot.z=next.z;}moved+=Math.hypot(pilot.x-ox,pilot.z-oz);simTime+=PILOT_TICK;acc=Math.max(0,acc-PILOT_TICK);}
 f0Probe?.move(moved,form,match.elapsed);
 const retreatBlend=retreat?.update(pilot,dt)??0;
 salvoBackstep=salvoPreparing?salvoBackstepBlend(salvoBackstep,{x:pilot.vx,z:pilot.vz},pilot.heading,dt):0;
 if(retreat)productionMotion?.setBackstep?.(retreatEligible?retreatBlend:0);
 const speed=Math.hypot(pilot.vx,pilot.vz),input=Math.hypot(x,z);
  battleAudio.flight(speed,moving&&form<.95,1-form);
 if(!life?.valley&&combat.hp>0&&hqRepairZone(pilot.x,pilot.z)){combat.hp=Math.min(combat.maxHp,combat.hp+dt*18);}
 if(pickupHeld&&(!practice||airliftPractice())){if(ground||form>=.05||!moving||army.cargo.length>=army.capacity)stopPickup();else{pickupDelay-=dt;if(pickupDelay<=0){pickupOne();pickupDelay=.12;}}}
 const altitude=T.MathUtils.lerp(cityFlightHeight(pilot.x,pilot.z,config.altitude),groundY(pilot.x,pilot.z),eased);
 plane.position.set(pilot.x,altitude+Math.sin(now*.004)*.12*(1-eased),pilot.z);
 plane.rotation.y=pilot.heading;plane.rotation.z=tilt*(1-eased);plane.rotation.x=-Math.min(.10,speed*.004)*(1-eased);poseAircraft(plane,form,speed,now,hero.has('engine'));
 plane.scale.setScalar(1);
 mech.root.position.set(pilot.x,altitude,pilot.z);mech.root.rotation.y=pilot.heading;
 mech.root.scale.setScalar(1);
 const oldWalk=walk;
 if(salvoFiring){groundVisualSpeed*=Math.exp(-20*dt);if(groundVisualSpeed<.02)groundVisualSpeed=0;}else if(ground&&form>.85){if(simTime>0)groundVisualSpeed+=(moved/simTime-groundVisualSpeed)*(1-Math.exp(-14*simTime));const stride=strideRatio(groundVisualSpeed,mechSpeed);if(!playable&&retreatEligible&&retreatBlend>0){const forward=groundMotion?.advance?.(0,moved,stride)??advanceGait(0,moved,stride);const back=backstepAdvance(0,moved,strideRatio(groundVisualSpeed,BACKSTEP_SPEED));walk=(walk+T.MathUtils.lerp(forward,back,retreatBlend))%(Math.PI*2);}else walk=playable?.advance?.(walk,moved,stride)??groundMotion?.advance?.(walk,moved,stride)??advanceGait(walk,moved,stride);}else{groundVisualSpeed=0;walk=0;}
 if(playable&&form<.05)syncPlayable(form,walk,0,null,{fire:0,spin:labSpin,recoil:0,speed,now,engine:hero.has('engine')});
 let target:ReturnType<Combat['update']>=null;let warning=awareness.warning;
 if(practice){
  if(prepLoadout)hero.update(dt,0,0,[],true);
  if(simRequested&&simCourse==='flight'){const gate=flightGates[flightGate];if(gate&&!ground&&form<.05&&near(pilot,gate,2.5)&&Math.abs(altitude-5)<2.5){flightGate++;courseEvent('gate');simulator?.setGate(flightGate);battleAudio.play('capture',pilot,.45);}if(flightGate===flightGates.length&&ground&&form>=.99&&inLandingZone(pilot))courseEvent('land');if(!ground&&form<.02&&prevForm>=.02)courseEvent('takeoff');simulator?.guideTo(pilot,courseGoals.complete?null:flightGates[flightGate]??(courseGoals.done[1]?null:flightLanding));}
  if(airliftPractice()){if(army.cargo.some(c=>c.id==='infantry')&&inDropZone(pilot)&&!ground&&form<.05)courseEvent('arrive');army.update(dt,pilot.x,pilot.z,!ground&&form<.05,combat,territory,speed,input,!!prepLoadout&&hero.has('aura'));territory.update(dt,army.units,combat);const b=territory.posts.find(p=>p.name==='B')!;if(b.owner==='blue')courseEvent('capture');simulator?.setAirliftStage(courseGoals.next,b.progress);simulator?.guideTo(pilot,courseGoals.complete||courseGoals.next===3?null:army.cargo.length?airliftDrop:airliftPad);}
  combat.airCannon(dt,pilot.x,pilot.z,pilot.heading,altitude,!ground&&form<.05);
  // Lab-only request. Let landing finish before asking the normal
  // equipment clock to draw. Never override automatic target selection.
  if(pendingDraw){
   if(!ground||combat.enemies.length)pendingDraw=false;
   else if(form>.95){
    combat.equipment.update(0,true,'saber');
    pendingDraw=false;
   }
  }
  target=combat.update(dt,pilot.x,pilot.z,ground&&form>.95,config.damage,config.range,[],!!playable||!!prepLoadout&&hero.has('twin'),undefined,undefined,!!prepLoadout&&hero.has('pierce'),true,hero);
  if(hudRefresh){const practicePortrait=el('practiceHud').querySelector<HTMLImageElement>('.practicePortrait img')!;const practiceArt=form>.5?'land':'flight';if(practicePortrait.dataset.form!==practiceArt){practicePortrait.dataset.form=practiceArt;practicePortrait.src=import.meta.env.BASE_URL+'ui/clite/'+practiceArt+'.webp';}el('practiceMode').textContent=form>.98&&(retreatBlend>.5||salvoBackstep>.5)?'MECH · BACKSTEP':form>.98?(!playable&&gaitProfile(strideRatio(groundVisualSpeed,mechSpeed)).run>.65?'MECH · RUN':'MECH'):form<.02?'FLIGHT':'TRANSFORMING';el('practiceWeapon').textContent=form>.95?(playable?(combat.melee.active?'GUN BASH · AUTO':'DUAL GATLING · AUTO'):combat.equipment.label):combat.airGunFiring?'AIR GUN · FIRING':form<.05?'AIR GUN · AUTO':'';el('practiceSpeed').textContent=speed.toFixed(0);el('practiceFps').textContent=el('fps').textContent;updateLiveMeter(el('practiceSpeedMeter').firstElementChild as HTMLElement,speed/Math.max(1,activeSpeed));el('practiceTargetCount').textContent=String(combat.enemies.length);if(simRequested&&simCourse!=='free')renderCourseHint();else if(mechVisual.review?.bastionDemo&&Number.isFinite(demoTime)){
    el('practiceNotice').textContent=salvoFiring?'全弹发射':salvoPreparing?'压低重心 · 预备':combat.enemies.length?'双枪射击':demoTime<1.45?'待机':demoTime<3.05?'重装行进':demoTime<5.3?'收枪':'自由驾驶 · R 重播';
   }else if(!combat.enemies.length)el('practiceNotice').textContent='Range clear · reset targets';else if(combat.melee.active)el('practiceNotice').textContent=playable?'CLOSE COMBAT · GUN BASH':'CLOSE COMBAT · AUTO BLADE';}
 }else{
 if(!life){
 const phase=warPhase(match.elapsed);army.unitCap=combat.unitCap=phase.cap;army.dispatchInterval=phase.dispatch;army.productionBays=phase.bays;if(phase.name!==phaseName){phaseName=phase.name;warTtl=3;el('warToast').textContent=phase.name+' · ARMY CAP '+phase.cap;}if(territory.blue>=2&&match.orange<400&&!assaultShown){assaultShown=true;warTtl=3;el('warToast').textContent='ENEMY HQ EXPOSED · PRESS THE ATTACK';}warTtl=Math.max(0,warTtl-dt);el('warToast').hidden=warTtl===0;
 army.income=incomeFor(territory.blue);
 }
 combat.beginExchange();
 army.update(dt,pilot.x,pilot.z,!ground&&form<.05&&combat.hp>0,combat,territory,speed,input,hero.has('aura'),life?undefined:match);
 if(!life&&!campaignF0)rival.update(dt,territory,combat,match,army.units,pilot.x,pilot.z,ground&&form>.95,!ground&&form<.05,altitude);
 target=combat.update(dt,pilot.x,pilot.z,ground&&form>.95,config.damage,config.range,army.units,hero.has('twin'),life?undefined:match,territory,hero.has('pierce'),false,hero);
 combat.airCannon(dt,pilot.x,pilot.z,pilot.heading,altitude,!ground&&form<.05);
 combat.resolveExchange();army.pruneLosses(combat);
 const beforeCaptures=territory.captures+territory.repairs.captures.blue;territory.update(dt,army.units,combat);
 if(f0Probe?.has('field-drop')){if(territory.posts.some(p=>p.name==='B'&&p.owner==='blue'))f0Probe.mark('post-captured',match.elapsed);if(territory.supplyReady('B'))f0Probe.mark('supply-linked',match.elapsed);}
 if(life){
  match.elapsed+=dt;
  life.director.tick(dt,pilot,match.deaths);
  if(territory.captures>beforeCaptures)battleAudio.play('capture',pilot,.8);
 }else{
 const blueRepairHero={x:pilot.x,z:pilot.z,hp:combat.hp,maxHp:combat.maxHp,ground:ground&&form>.95},orangeRepairHero={x:rival.root.position.x,z:rival.root.position.z,hp:rival.hp,maxHp:rival.maxHp,ground:rival.ground&&rival.form>.95};const priorRepairCaptures=structuredClone(territory.repairs.captureRoles);territory.repairs.update(dt,army.units,combat.enemies,blueRepairHero,orangeRepairHero);for(const side of ['blue','orange'] as const)for(const role of ['infantry','rocket'] as const)report.add(side,role,'repairCaptures',territory.repairs.captureRoles[side][role]-priorRepairCaptures[side][role]);combat.hp=blueRepairHero.hp;rival.hp=orangeRepairHero.hp;
 if(territory.captures+territory.repairs.captures.blue>beforeCaptures)battleAudio.play('capture',pilot,.8);
 if(Math.floor(lastOrangeHp/80)>Math.floor(match.orange/80))combat.fx.burst(new T.Vector3(HQ_X,3,0),true);if(Math.floor(lastBlueHp/80)>Math.floor(match.blue/80))combat.fx.burst(new T.Vector3(-HQ_X,3,0),true);lastOrangeHp=match.orange;lastBlueHp=match.blue;
 awareness.update(dt,{blueHp:match.blue,orangeHp:match.orange,posts:territory.posts});warning=awareness.warning;const stand=army.stand;
 el('matchHud').classList.toggle('hqAlert',renderBattleAlert(el('battleAlert'),warning,stand,army.ready));
 if(stand.holding||stand.launch>0)el('warToast').hidden=true;
 match.update(dt,territory.blue,territory.orange);if(match.outcome==='playing')comms?.battleAt(match.elapsed,{stand:stand.holding?'rally':stand.launch>0?'charge':undefined,captures:awareness.captures,losses:awareness.losses,hq:match.blue,hero:combat.hp,heroMax:combat.maxHp,rivalKills:combat.rivalKills},!el('heroChoices').hidden||!el('panel').hidden,liveSortie.fromDeck);report.sample(match.elapsed,match.blue,match.orange,territory.posts.map(p=>p.owner),match.outcome!=='playing');
 const time=Math.ceil(MATCH_SECONDS-match.elapsed);el('matchTime').textContent=Math.floor(time/60)+':'+String(time%60).padStart(2,'0');el('blueHp').textContent=String(Math.ceil(match.blue));el('orangeHp').textContent=String(Math.ceil(match.orange));updateLiveHQ(el('blueBar'),match.blue,HQ_HP);updateLiveHQ(el('orangeBar'),match.orange,HQ_HP);
 if(match.outcome!=='playing')showResult();
 }
 hero.update(dt,combat.kills,army.freshDeployed,territory.posts.filter(p=>p.owner==='blue').map(p=>p.name),combat.hp>0);heroHudClock-=dt;if(heroHudClock<=0){heroHudClock=.05;renderHero();}
 }
 if(salvoFiring&&salvoEvents){combat.bastionAreaDamage(pilot,salvoHeading,salvoEvents.damageTicks,config.damage);combat.bastionSweep(pilot,salvoHeading,salvoEvents.pairs);}
 const salvoEnd=salvoPoint(pilot,salvoHeading,salvoFiring?sweepAngle(fullSalvo!.elapsed):0);
 const aimPoint=salvoFiring||salvoPreparing?new T.Vector3(salvoEnd.x,.7,salvoEnd.z):combat.heroAim??(target?target.root.position.clone().add(new T.Vector3(0,1,0)):null);
 if(trial)reviewAim=aimPoint;
 const aim=combat.melee.active?combat.melee.angle-pilot.heading:aimPoint?Math.atan2(aimPoint.x-pilot.x,aimPoint.z-pilot.z)-pilot.heading:null;
 let labFrame:PlayableFrame|undefined;
 if(playable&&bastionMotion){
  const ready=ground&&form>.95&&moving;
  if(!ready)bastionMotion.reset();
  const raised=ready?combat.gatling.raise:0;
  const charge=salvoPreparing?fullSalvo!.charge:0;
  const pairs=ready&&!salvoFiring?combat.heroShots.length/2:0;
  const motion=bastionMotion.advance(dt,raised,pairs,charge,salvoFiring?fullSalvo!.elapsed:null);
  const rotorTarget=ready?(salvoFiring?1:salvoPreparing?charge:combat.gatling.spin):combat.airGunFiring?1:0;
  labRotorSpeed+=(rotorTarget-labRotorSpeed)*(1-Math.exp(-18*dt));
  labSpin=(labSpin+dt*(salvoFiring?68:42)*labRotorSpeed)%(Math.PI*2);
  // Keep the last sight line as the wrists unwind after a kill or the final sweep.
  if(!ready||!motion.fire)hasMark=false;
  else if(aimPoint){lastMark.copy(aimPoint);hasMark=true;}
  const tracking=ready&&aim!==null&&(motion.fire>0||combat.melee.active);
  const goal=tracking?T.MathUtils.clamp(Math.atan2(Math.sin(aim),Math.cos(aim)),-1.15,1.15):0;
  labAim=T.MathUtils.lerp(labAim,goal,1-Math.exp(-(tracking?20:10)*dt));
  // Carry the last travel direction through the short settling step on release.
  if(!salvoFiring){
   lastAimMove=salvoPreparing&&speed>.08?{x:(pilot.vx*Math.cos(pilot.heading)-pilot.vz*Math.sin(pilot.heading))/speed,z:(pilot.vx*Math.sin(pilot.heading)+pilot.vz*Math.cos(pilot.heading))/speed}:undefined;
   lastBackstep=salvoPreparing?salvoBackstep:retreatEligible?retreatBlend:0;
  }
  labFrame={...motion,bash:combat.melee.progress,aimMove:lastAimMove,backstep:lastBackstep,spin:labSpin,
   recoil:salvoFiring?salvoRecoil(fullSalvo!.elapsed):ready?combat.gatling.recoil:0,
   target:hasMark&&!combat.melee.active?lastMark:null,speed,now:ready?motion.now:now,engine:hero.has('engine')};
 }
 if(playable){if(form>.95)syncPlayable(form,walk,strideRatio(groundVisualSpeed,mechSpeed),labAim,labFrame);}else (groundMotion?.pose??mechVisual?.pose??poseMech)(mech,walk,groundVisualSpeed,eased,aim,combat.melee.progress,mechSpeed,combat.cd,hero.has('twin'),dt,combat.equipment,combat.heroShots[0]?.weapon??null);
 if(moving&&ground&&prevForm>.98&&form>.98){const stride=strideRatio(groundVisualSpeed,mechSpeed);for(const foot of footContacts(oldWalk,walk,moved,stride))combat.fx.footfall((playable?.feet??mech.feet)[foot].getWorldPosition(new T.Vector3()),pilot.heading,stride,!!playable);}
 if(!simulator?.root.visible&&moving&&!ground&&form<.1&&altitude<5.8&&speed>3)vegetation?.disturb(pilot.x-Math.sin(pilot.heading)*2,pilot.z-Math.cos(pilot.heading)*2,3.2,.23* Math.min(1,speed/12));
 if(!simulator?.root.visible)vegetation?.update(dt);
 if(!playable&&aimPoint&&mech.gun.visible)aimRifle(mech,aimPoint);
 if(playable&&salvoEvents?.waves[0]===0){
  for(const foot of playable.feet)combat.fx.bastionBrace(foot.getWorldPosition(new T.Vector3()),pilot.heading);
 }
 if(salvoFiring&&playable?.salvoPorts&&salvoEvents)for(const wave of salvoEvents.waves)combat.bastionWave(pilot,salvoHeading,wave,playable.salvoPorts.map(p=>p[wave%p.length].getWorldPosition(new T.Vector3())));
 for(const shot of combat.heroShots)combat.fireWeapon(playableMuzzle(shot.secondary),shot.target,false,shot.weapon,!playable||!shot.secondary);
 // Authoritative simulation and muzzle events above finish before visual sampling.
 const visual=presentation.sample(pilot,acc),visualAltitude=T.MathUtils.lerp(cityFlightHeight(visual.x,visual.z,config.altitude),groundY(visual.x,visual.z),eased);
 const turn=Math.atan2(Math.sin(visual.heading-previousVisualHeading),Math.cos(visual.heading-previousVisualHeading));previousVisualHeading=visual.heading;
 tilt+=(T.MathUtils.clamp(-turn/Math.max(.008,dt)*.065,-.43,.43)-tilt)*(1-Math.exp(-7*dt));
 plane.position.set(visual.x,visualAltitude+Math.sin(now*.004)*.12*(1-eased),visual.z);plane.rotation.y=visual.heading;plane.rotation.z=tilt*(1-eased);
 mech.root.position.set(visual.x,visualAltitude,visual.z);mech.root.rotation.y=visual.heading;
 groundMotion?.plant?.(mech,walk,dt);
 if(playable)syncPlayable(form,walk,strideRatio(groundVisualSpeed,mechSpeed),labAim,labFrame);
 showForm(form,combat.hp>0);
 if(downReview&&reviewDelay>0&&(reviewDelay-=dt)<=0&&combat.hp>0){
  combat.damagePlayer(combat.hp);
  showForm(form,false);
 }
 if(!practice){
  playerCrash.update(dt);rivalCrash.update(dt);
  if(game.dataset.crash!==playerCrash.phase)game.dataset.crash=playerCrash.phase;
 }
 marker.visible=combat.hp>0&&(!practice||airliftPractice())&&pickupHeld&&!ground;const anchorY=groundY(visual.x,visual.z)+.55;marker.position.set(visual.x,anchorY,visual.z);tether.position.set(visual.x,anchorY,visual.z);tether.scale.y=Math.max(.01,(visualAltitude-anchorY)/5);tether.visible=!ground&&pickupHeld;marker.material.color.setHex(pickupHeld?0x9dffd1:0x9fe9ff);
 camX+=(visual.x+visual.vx*.20-camX)*(1-Math.exp(-4*dt));camZ+=(visual.z+visual.vz*.20-camZ)*(1-Math.exp(-4*dt));
 if(campaignF0)f0Pitch+=(f0Camera(f0View,form).pitch-f0Pitch)*(1-Math.exp(-5*dt));
 half+=(frustumTarget()*(!bastionBattleView&&(salvoFiring||salvoPreparing)?1.16:1)-half)*(1-Math.exp(-5*dt));updateCameraFrustum(aspect,life?.valley&&!map?life.valley.flightNear(half):.1);
 camera=weakPerspective&&!map&&!(practice&&inspectMech)?perspectiveCamera:orthoCamera;const boundX=Math.max(0,FIELD_X-half*aspect*.78),boundZ=Math.max(0,FIELD_Z-half*1.12);const inspection=practice&&!map?facilityTargets[facilityView]:undefined;const cx=map?0:inspection?inspection.x:T.MathUtils.clamp(camX,-boundX,boundX),cz=map?0:inspection?inspection.z:T.MathUtils.clamp(camZ,-boundZ,boundZ);if(practice&&inspectMech&&!map){const headView=inspectAngle==='head'&&ground,centerY=visualAltitude+(ground?(headView?5.02:2.67):0),a=visual.heading+(inspectAngle==='side'?Math.PI/2:inspectAngle==='rear'?Math.PI:inspectAngle==='three'||inspectAngle==='belly'?.72:0);const top=!ground&&inspectAngle==='top',belly=!ground&&inspectAngle==='belly',distance=top?.05:belly?10:16;camera.position.set(visual.x+Math.sin(a)*distance,top?visualAltitude+16:belly?Math.max(.35,visualAltitude-3.8):inspectAngle==='three'?visualAltitude+9:centerY+.20,visual.z+Math.cos(a)*distance);camera.lookAt(visual.x,centerY,visual.z);}else if(life?.valley){
  const view=life.valley.frame(camX,camZ,half,aspect,map,life.focus!.update(visualAltitude,eased,dt));
  positionFollowCamera(view.x,view.z);camera.position.y+=view.y;
 }else positionFollowCamera(cx,cz);
 if(sector){sector.visible=!!fullSalvo?.preparing||salvoFiring;sector.children[0].visible=!salvoFiring;sector.position.set(visual.x,.16,visual.z);sector.rotation.y=salvoHeading;updateSectorAnimation(now,salvoFiring,fullSalvo?.charge??0);}
 if(specialInput.held&&!specialReady())cancelSpecial();specialInput.hold(dt);renderSpecial();lockDisplay.range(lockWeapon.state.active,visual.x,visual.z,dt,lockWeapon.state.locked.length>=lockWeapon.state.capacity);
 blueRings.update(army.units,practice?0:army.squad.seconds);
 orangeRings.update(combat.enemies,practice?0:rival.squad.seconds);
 const showAllHealth=el<HTMLInputElement>('allUnitHealth').checked,worldPerPixel=2*half/Math.max(1,vh);
 for(const u of army.units)updateUnitHealth(u.bar,u.root,camera,worldPerPixel,u.hp,u.card.hp,u.shield,showAllHealth,u.fall,!!u.squad);
 for(const u of combat.enemies)updateUnitHealth(u.bar,u.root,camera,worldPerPixel,u.hp,u.card.hp,u.shield,showAllHealth,u.fall,!!u.squad);
 if(hudRefresh&&!el('panel').hidden){el('cityStatus').textContent='Structures destroyed: '+city?.destroyed;const fxCount=combat.fx.counts;el('fxStatus').textContent='FX: '+fxCount.projectiles+' projectiles · '+fxCount.clouds+' clouds · '+fxCount.scars+' marks';}battleBoundary.update(visual.x,visual.z,!practice&&!life?.valley);if(simulator?.root.visible)simulator.syncCity(city!.buildings);else animateWorld(dt);renderer.render(scene,camera);
 radarClock-=dt;if(!practice&&!life&&radarClock<=0){radarClock=.125;renderDispatchFocus();const fronts=frontStatus(army.units,combat.enemies,territory.posts);for(const [i,f] of fronts.entries()){const hud=el('hudPost'+territory.posts[i].name);hud.dataset.contact=String(f.contact!==null);hud.querySelector('em')!.textContent='BLUE '+f.blue+' / '+f.orange+' RED';hud.title=f.mode.toUpperCase()+' · '+f.blue+' allied / '+f.orange+' enemy assigned · '+(army.tactics.plan?.lane===f.z?'Automatic reinforcement priority':'Automatic distribution');}drawMinimap(el<HTMLCanvasElement>('radar'),{fronts,posts:territory.posts,repairs:territory.repairs.sites,
 friendlySquad:army.units.filter(u=>u.squad&&u.hp>0).map(u=>u.root.position),
 rivalSquad:combat.enemies.filter(u=>u.squad&&u.hp>0).map(u=>u.root.position),
 friends:army.units.filter(u=>u.hp>0&&!isAir(u.card.id)).map(u=>u.root.position),enemies:combat.enemies.filter(e=>e.hp>0&&!isAir(e.card.id)).map(e=>e.root.position),friendlyAir:army.units.filter(u=>u.hp>0&&isAir(u.card.id)).map(u=>u.root.position),enemyAir:combat.enemies.filter(e=>e.hp>0&&isAir(e.card.id)).map(e=>e.root.position),player:combat.hp>0?pilot:null,rival:rival.hp>0?rival.root.position:null,center:{x:cx,z:cz},halfX:half*aspect,halfZ:half*Math.hypot(65,48)/65,hqAlert:!!warning?.hq,heading:pilot.heading});}
 lockDisplay.update(lockWeapon.state,camera,vw,vh);
 playerHealth(camera,plane.position,form,vw,vh,combat.hp,combat.maxHp,hero.level,!practice);rivalHealth(camera,rival.root.position,rival.form,vw,vh,rival.hp,rival.maxHp,rival.hero.level,!practice&&rival.root.visible);
 for(const label of labels){
  const q=new T.Vector3(label.x,label.y,label.z).project(camera),node=el(label.id),outside=Math.abs(q.x)>.88||Math.abs(q.y)>.73;
  node.hidden=outside;
  node.style.left=T.MathUtils.clamp((q.x*.5+.5)*vw,65,vw-65)+'px';node.style.top=T.MathUtils.clamp((-q.y*.5+.5)*vh,game.classList.contains('touch-layout')?45:72,vh*.73)+'px';
  node.classList.remove('offscreen');
  if(label.id==='depotLabel'){node.textContent='HQ · ALL UNITS';node.hidden=outside||!map;}
  else if(label.id.startsWith('repairLabel')){const site=territory.repairs.sites.find(s=>'repairLabel'+s.id===label.id)!;node.classList.add('repairLabel');node.dataset.owner=site.owner;node.dataset.contested=String(site.contested||site.owner==='blue'&&site.threatened||site.owner==='orange'&&site.orangeThreatened);if(!node.firstElementChild)node.innerHTML='<span class="repairCross" aria-hidden="true"></span><span class="repairName">'+site.id+' · REPAIR</span>';node.title=site.id+' · Repair station';node.dataset.near=String(map||Math.hypot(pilot.x-site.x,pilot.z-site.z)<13||site.contested);node.dataset.capturing=String(site.contested||Math.abs(site.progress)>.02&&Math.abs(site.progress)<.98);node.style.setProperty('--capture-progress',String(Math.abs(site.progress)));}
 }
 if(hudRefresh){
 for(const p of territory.posts){
  const hud=el('hudPost'+p.name);hud.dataset.owner=p.owner;hud.dataset.contested=String(p.contested);hud.dataset.cut=String(p.owner==='blue'&&p.threatened);hud.dataset.link=String(p.owner==='blue'&&territory.supplyReady(p.name));hud.querySelector(':scope > span')!.textContent=p.contested?'CONTEST':p.threatened&&p.owner==='blue'?'CUT OFF':p.owner==='blue'?(territory.supplyReady(p.name)?'SUPPLY':'LINK '+Math.ceil(SUPPLY_LINK_SECONDS-p.supplyTime)+'s'):p.owner==='orange'?'ENEMY':'NEUTRAL';
  hud.setAttribute('aria-label',p.name+' · '+p.title+' · '+hud.querySelector(':scope > span')!.textContent);hud.title=hud.getAttribute('aria-label')!;
  const mark=hud.querySelector<HTMLElement>('.cl-post')!;mark.style.setProperty('--post',p.owner==='blue'?'#42b4ef':p.owner==='orange'?'#f3a04b':'#a7b2bd');mark.classList.toggle('contested',p.contested);const bar=mark.querySelector('i')!;bar.style.width=Math.abs(p.progress)*100+'%';bar.style.background=p.progress<0?'#f3a04b':'#42b4ef';const node=el('postLabel'+p.name);node.dataset.owner=p.owner;node.dataset.capturing=String(p.contested||Math.abs(p.progress)>.02&&Math.abs(p.progress)<.98);node.style.setProperty('--capture-progress',String(Math.abs(p.progress)));node.title=p.name+' · '+p.title;node.textContent=game.classList.contains('touch-layout')&&!map?p.name:p.name+' · '+p.title;node.dataset.compact=String(game.classList.contains('touch-layout')&&!map);
 }
 const rivalSquad=rival.squad.seconds>0?rival.squad.active?.name??'':'';
 if(el('rivalStatus').dataset.squad!==rivalSquad)el('rivalStatus').dataset.squad=rivalSquad;
 el('frontMessage').textContent=territory.message;el('rivalStatus').textContent=(rivalFrame==='bastion'?'BASTION':'RIVAL')+' LV '+rival.hero.level+' · '+(rival.hp<=0?'RESPAWN':Math.ceil(rival.hp/rival.maxHp*100)+'% · '+rival.state);
 el('speed').textContent=speed.toFixed(0);el('speedbar').style.width=Math.min(100,speed/Math.max(.1,activeSpeed)*100)+'%';el('alt').textContent=altitude.toFixed(1);
 el('mode').textContent=form>.98?'MECH MODE':form<.02?(combat.airGunFiring?'AIR GUN · FIRING':'FLIGHT MODE'):'TRANSFORMING';
 el('hp').textContent=Math.ceil(combat.hp)+'/'+combat.maxHp;el('hpbar').style.width=combat.hp/combat.maxHp*100+'%';el('kills').textContent=String(combat.kills);
 el('credits').textContent=String(Math.floor(army.credits));el('income').textContent='+'+army.income+'/s';el('cargoValue').textContent=army.cargo.length+' / '+army.capacity;updateLiveCargo(el('liveCargoPips'),army.cargo.length,army.capacity);
 el('armyStatus').textContent=army.message;
 const jobs=army.queue.slice(0,army.productionBays);const job=jobs[0];el('production').textContent=jobs.length?jobs.map(j=>j.card.icon+' '+Math.max(0,j.remaining).toFixed(1)+'s').join(' · ')+(army.queue.length>jobs.length?' +'+(army.queue.length-jobs.length):''):'Idle · '+army.productionBays+' bays';el('forceCount').textContent='FIELD '+army.units.length+' / '+combat.enemies.length;el('forceCount').title='Current blue / red ground troops';
 el('buildProgress').style.width=(job?(1-job.remaining/job.card.time)*100:0)+'%';
 el('readySlots').textContent=(army.ready.length?activeDeck.filter(c=>army.stock(c)>0).map(c=>c.icon+'×'+army.stock(c)).join(' · '):'Empty');
 el('cargoSlots').textContent=Array.from({length:army.capacity},(_,i)=>army.cargo[i]?.icon??'—').join(' · ');
 el('loadProgress').style.width=army.cargo.length/army.capacity*100+'%';const service=el('serviceFeedback');const fieldRepair=!practice?territory.repairs.serviceAt(pilot,'blue'):undefined,healing=combat.hp>0&&combat.hp<combat.maxHp&&(hqRepairZone(pilot.x,pilot.z)||!!fieldRepair);service.hidden=!(healing||pickupHeld);service.textContent=healing?(fieldRepair?'✚ '+fieldRepair.id+' · +'+HERO_REPAIR_RATE+' HP/s':'✚ HQ SERVICE · +18 HP/s'):'PICKUP · '+army.cargo.length+'/'+army.capacity;
 el('armyStatus').textContent=combat.hp>0&&combat.hp<combat.maxHp&&hqRepairZone(pilot.x,pilot.z)?'HQ service zone · repairing':fieldRepair&&combat.hp>0&&combat.hp<combat.maxHp?'Field repair · '+fieldRepair.id:army.cargo.length===army.capacity?'Cargo full · DROP to deploy':army.message;
 cardButtons.forEach((b,i)=>{const c=activeDeck[i],on=army.auto.has(c.id),n=army.pending(c),stock=army.stand.holding?army.stock(c):0,field=army.fieldCount(c);b.dataset.queued=n?String(n):'';b.dataset.stock=String(stock);b.setAttribute('aria-pressed',String(on));b.querySelector('.cl-on')!.textContent=on?'ON':'OFF';b.querySelector('.unitCount')!.textContent=String(field);b.querySelector('.unitStock')!.textContent=stock?'◈ '+stock:'';b.querySelector('.unitStock')!.classList.toggle('empty',stock===0);b.title=c.name+' · '+c.cost+' credits · '+field+' field / '+(stock?stock+' rallying / ':'')+n+' building · Click to toggle';});
 }
 loadButton.setAttribute('aria-pressed',String(pickupHeld));loadButton.disabled=!!life&&!life.canLoad(pilot)||ground||form>=.05||combat.hp<=0||army.cargo.length>=army.capacity;
 const dropButton=el<HTMLButtonElement>('drop');dropButton.disabled=!!life&&!life.canDrop(pilot)||!army.canDrop(pilot.x,pilot.z,!ground&&form<.05)||combat.hp<=0;
 const cargo=cargoHUD(army.cargo.length,army.capacity,pickupHeld,loadButton.disabled,dropButton.disabled);setActionState('load',cargo.load.state,0,cargo.load.text);setActionState('drop',cargo.drop.state,0,cargo.drop.text);
 updateSquad(army,!practice);
 const shift=shiftHUD(ground,form,combat.hp>0,walkable(pilot.x,pilot.z));setActionState('transform',shift.state,shift.progress,shift.text);
 el('objectiveTitle').textContent=combat.hp<=0?'Mech disabled':army.cargo.length?'Cargo aboard':ground?'Ground engagement':'Capture the frontline';
 el('objectiveText').textContent=combat.hp<=0?'Reinforcements incoming · respawning':army.cargo.length?'Drop near '+(territory.posts.find(p=>p.z===nearestLane(pilot.z))?.name??'outpost')+' • Infantry capture':ground?'Auto fire • Take off to transport':'LOAD over friendly troops • Control A / B / C';
 el('game').classList.toggle('hit',combat.hit>0);
 if(f0Probe&&hudRefresh){game.dataset.f0Position=JSON.stringify({x:pilot.x,z:pilot.z,form,hp:combat.hp,cargo:army.cargo.length,foes:combat.enemies.length});game.dataset.f0Camera=JSON.stringify({view:f0View,half,pitch:f0Pitch,fov:perspectiveCamera.fov});f0Render();}
 life?.update(pilot,form,army,combat,camera,clearInput,plane);
 fpsT+=wallDt;frames++;worstFrame=Math.max(worstFrame,wallDt*1000);if(fpsT>.5){const fps=el('fps');fps.textContent=Math.round(frames/fpsT).toString();fps.title='Worst frame in sample: '+worstFrame.toFixed(1)+' ms';fpsT=0;frames=0;worstFrame=0;}
 scope.frame(frame);
}
// No service worker: compare the running build with the latest deployed manifest.
let pendingVersion:string|null=null,dismissedVersion:string|null=null,checking=false,refreshing=false;
const attemptedVersion=new URL(location.href).searchParams.get(UPDATE_PARAM);
if(attemptedVersion&&!newerVersion(attemptedVersion,CURRENT_VERSION)){
 const clean=new URL(location.href);clean.searchParams.delete(UPDATE_PARAM);clean.searchParams.delete('skyfront-reload');
 history.replaceState(history.state,'',clean.href);
}
function playingMatch(){return session==='match'&&match.outcome==='playing';}
function restartForUpdate(){
 if(!pendingVersion||playingMatch()||refreshing)return;
 refreshing=true;clearInput();
 location.replace(updateUrl(location.href,pendingVersion,Date.now()));
}
function refreshUpdateUI(startup=false){
 const action=updateAction({pending:pendingVersion,dismissed:dismissedVersion,attempted:attemptedVersion,startup,playing:playingMatch(),inResult:session==='match'&&match.outcome!=='playing',visible:!document.hidden});
 const notice=el('updateNotice'),result=el('resultUpdate');
 const show=action==='prompt';
 if(show&&notice.hidden)clearInput();
 notice.hidden=!show;result.hidden=action!=='result';
 if(pendingVersion){
  el('updateMessage').textContent='v'+CURRENT_VERSION+' → v'+pendingVersion+' · Restart to load the new build. Your saved preferences are kept.';
  result.textContent='UPDATE TO v'+pendingVersion;
  el('updateStatus').textContent=playingMatch()?'v'+pendingVersion+' available · after this battle':'v'+pendingVersion+' available';
 }
 if(action==='reload')restartForUpdate();
}
async function checkUpdates(manual=false,startup=false){
 if(manual){dismissedVersion=null;el('updateStatus').textContent='Checking for updates…';}
 if(checking||refreshing)return;
 checking=true;
 const controller=new AbortController(),timer=scope.later(()=>controller.abort(),8000);scope.own(()=>controller.abort());
 try{
  const latest=await fetchRelease(new URL(import.meta.env.BASE_URL,location.href).href,Date.now(),controller.signal);if(!scope.active)return;
  const next=newerVersion(latest,CURRENT_VERSION);
  if(next){if(next!==pendingVersion)dismissedVersion=null;pendingVersion=next;refreshUpdateUI(startup);}
  else{if(typeof latest!=='string'||!/^\d+\.\d+\.\d+$/.test(latest))throw Error('Invalid version');pendingVersion=null;refreshUpdateUI();el('updateStatus').textContent='Current version · v'+CURRENT_VERSION;}
 }catch{if(manual)el('updateStatus').textContent='Could not check · try again online';}
 finally{clearTimeout(timer);checking=false;}
}
el('checkUpdates').onclick=()=>{void checkUpdates(true);};
el('updateNow').onclick=restartForUpdate;el('resultUpdate').onclick=restartForUpdate;
el('updateLater').onclick=()=>{dismissedVersion=pendingVersion;refreshUpdateUI();focusBattlefield();};
scope.events(document).addEventListener('visibilitychange',()=>{if(!document.hidden){refreshUpdateUI();void checkUpdates();}});
scope.events(window).addEventListener('pageshow',event=>{if(event.persisted){refreshUpdateUI();void checkUpdates();}});
const liveSortie=new LiveSortie(game,commsEnabled);
const debrief=!life&&!campaignF0&&!simRequested&&useDebrief(resultUrl)?new Debrief(el('matchEnd'),
 ()=>resultUrl.searchParams.get('comms')!=='0'&&el<HTMLInputElement>('soundEnabled').checked?Number(el<HTMLInputElement>('soundVolume').value)/100:0,
 resultSample?sampleReport:undefined,battleFrame==='bastion'):null;
if(debrief){
 scope.onDeparture(()=>debrief.stop());
 scope.own(()=>debrief.reset());
 scope.events(window).addEventListener('pagehide',()=>debrief.stop());
 scope.events(document).addEventListener('visibilitychange',()=>{if(document.hidden)debrief.stop();});
}
if(commsEnabled){game.dataset.commsExperiment='loading';void import('./live-comms').then(m=>{if(!scope.active)return;comms=new m.LiveComms(game,liveSortie.root,el('matchEnd').querySelector<HTMLElement>('.resultCard')!,scope,active=>{if(commsDucking===active)return;commsDucking=active;liveSortie.setMix(el<HTMLInputElement>('soundEnabled').checked,Number(el<HTMLInputElement>('soundVolume').value)/100,active?.55:1);});syncSortieMix();}).catch(e=>{game.dataset.commsExperiment='unavailable';console.warn('Comms experiment',e);});}
scope.onDeparture(()=>{liveSortie.fadeDeparture();battleAudio.leaveScene();});scope.own(()=>{liveSortie.dispose();battleAudio.leaveScene();});battleAudio.enterScene();el<HTMLInputElement>('soundEnabled').checked=battleAudio.settings.enabled;el<HTMLInputElement>('soundVolume').value=String(Math.round(battleAudio.settings.volume*100));
for(const event of ['touchend','pointerup','click','keydown'])scope.events(window).addEventListener(event,e=>{if(e.isTrusted)liveSortie.resumeOnGesture();},{capture:true,passive:true});
scope.events(document).addEventListener('visibilitychange',()=>liveSortie.visibility(!document.hidden));scope.events(window).addEventListener('pagehide',()=>liveSortie.visibility(false));
// Explicit developer-only review hook; never installed by ordinary comms=1.
if(commsEnabled&&new URL(location.href).searchParams.get('commsReview')==='1')scope.events(window).addEventListener('skyfront-comms-review',e=>{if(session!=='match'||liveSortie.active||match.outcome!=='playing')return;const cue=(e as CustomEvent<string>).detail;if(cue==='hq-attack')match.damage('blue',1);else if(cue==='hq-critical')match.damage('blue',Math.max(0,match.blue-190));else if(cue==='rival-shotdown')combat.damageEnemy(rival,rival.hp);else if(cue==='hero-critical')combat.damagePlayer(Math.max(0,combat.hp-combat.maxHp*.2));else if(cue==='hero-shotdown')combat.damagePlayer(combat.hp);else if(cue==='victory')match.damage('orange',match.orange);else if(cue==='defeat')match.damage('blue',match.blue);});
const simMusicButton=simRequested?document.createElement('button'):null;
if(simMusicButton){simMusicButton.id='sim-music';simMusicButton.type='button';simMusicButton.textContent='READY ROOM BGM';el('soundTest').insertAdjacentElement('afterend',simMusicButton);}
const simMusic=simMusicButton?bindReadyRoom(game,simMusicButton,scope,false):null;
const courseGoalPanel=document.createElement('section');courseGoalPanel.id='sim-goals';courseGoalPanel.hidden=true;courseGoalPanel.setAttribute('aria-label','Training objectives');el('practiceNotice').insertAdjacentElement('afterend',courseGoalPanel);
let goalRenderKey='';
function renderCourseGoals(){
 const active=simRequested&&session==='playground'&&simCourse!=='free';courseGoalPanel.hidden=!active;
 if(!active){delete game.dataset.courseProgress;delete game.dataset.courseComplete;return;}
 const labels=goals[simCourse],key=simCourse+':'+courseGoals.done.join(',')+':'+courseGoals.gates;
 game.dataset.courseProgress=courseGoals.count+'/'+labels.length;game.dataset.courseComplete=String(courseGoals.complete);game.dataset.courseStage=String(courseGoals.next);
 if(key===goalRenderKey)return;goalRenderKey=key;
 courseGoalPanel.innerHTML='<div class="sim-goal-header"><strong>'+ (courseGoals.complete?'TRAINING COMPLETE':'TRAINING OBJECTIVES')+'</strong><b>'+courseGoals.count+'/'+labels.length+'</b></div><div class="sim-goal-progress"><i style="width:'+100*courseGoals.count/labels.length+'%"></i></div>'+labels.map((label,i)=>'<div class="sim-goal-row" data-done="'+courseGoals.done[i]+'" data-current="'+(courseGoals.next===i)+'"><i>'+ (courseGoals.done[i]?'✓':courseGoals.next===i?'›':'·')+'</i><span>'+label+(simCourse==='flight'&&i===0?' ('+courseGoals.gates+'/3)':'')+'</span></div>').join('');
}
function courseEvent(event:CourseEvent){if(!simRequested||session!=='playground'||simBuilding||courseGoals.complete)return;const changed=courseGoals.event(event);renderCourseGoals();if(changed){battleAudio.play('capture',pilot,.38);if(courseGoals.complete&&!prepLoadout)recordCompleted(simCourse);}}
function renderCourseHint(){
 renderCourseGoals();let hint='';
 if(courseGoals.complete)hint='COMPLETE · CONTINUE OR EXIT SIM';
 else if(simCourse==='flight'){const target=flightGates[flightGate];hint=target?'GATE '+(flightGate+1)+' · '+Math.round(Math.hypot(pilot.x-target.x,pilot.z-target.z))+' M · FOLLOW ARROW':courseGoals.done[1]?'TRANSFORM TO FLIGHT':'LAND ON MARKED PAD · '+Math.round(Math.hypot(pilot.x-flightLanding.x,pilot.z-flightLanding.z))+' M';}
 else if(airliftPractice()){const b=territory.posts.find(p=>p.name==='B')!;hint=courseGoals.next===3?'B CAPTURE · '+Math.round(Math.max(0,b.progress)*100)+'%':army.cargo.length?'CARGO '+army.cargo.length+'/'+army.capacity+' · '+(inDropZone(pilot)?'DROP NOW':'FLY TO DROP ZONE · '+Math.round(Math.hypot(pilot.x-airliftDrop.x,pilot.z-airliftDrop.z))+' M'):'LOAD AT BLUE PAD · '+Math.round(Math.hypot(pilot.x-airliftPad.x,pilot.z-airliftPad.z))+' M';}
 else if(simCourse==='ground')hint=courseGoals.done[0]?'CLOSE IN · AUTO SABER':'LAND · KEEP TARGET IN RIFLE RANGE';
 else if(simCourse==='weapons')hint=courseGoals.done[0]?'LOCK AND HIT AIR TARGET':'HOLD SALVO · RELEASE AT 3 LOCKS';
 if(!combat.enemies.length&&(simCourse==='ground'||simCourse==='weapons')&&!courseGoals.complete)hint='RESET TARGETS TO RETRY';
 if(el('practiceNotice').textContent!==hint)el('practiceNotice').textContent=hint;
}
const simCoursePicker=document.createElement('section');simCoursePicker.id='sim-course-picker';simCoursePicker.hidden=true;simCoursePicker.innerHTML='<label for="sim-course-select">TRAINING COURSE</label><select id="sim-course-select">'+courses.map(c=>'<option value="'+c.id+'">'+c.title+'</option>').join('')+'</select><button type="button" id="sim-course-apply">REBUILD SPACE ›</button>';el('labStart').closest('.labQuick')?.insertAdjacentElement('beforebegin',simCoursePicker);
const simCourseSelect=simCoursePicker.querySelector<HTMLSelectElement>('select')!;simCoursePicker.querySelector<HTMLButtonElement>('button')!.onclick=()=>{if(!simRequested||session!=='playground'||simBuilding)return;simCourse=parseCourse(simCourseSelect.value);courseGoals=new CourseObjectives(simCourse);enterMode('playground');beginSimulatorBuild();};
const entryUrl=new URL(route.href),hubRequested=entryUrl.searchParams.get('deploy')==='hub',hubSetup=parseHubLaunch(entryUrl.searchParams);
if(campaignF0){
  game.dataset.campaignF0='true';
  const box=document.createElement('section');box.id='f0-review';box.setAttribute('aria-label','Campaign F0 evidence');
  box.innerHTML=`<h3>SHARED FIELD ENCOUNTER</h3><p>Reference v${F0_REFERENCE_VERSION} · Seed ${F0_SEED} · Frontline test terrain, not Lifeline.</p><div class="f0-links"><a href="./campaign-lab.html?frame=vanguard&view=${f0View}" ${battleFrame==='vanguard'?'aria-current="page"':''}>Vanguard</a><a href="./campaign-lab.html?frame=bastion&view=${f0View}" ${battleFrame==='bastion'?'aria-current="page"':''}>Bastion</a></div><label for="f0-view">Camera profile</label><select id="f0-view"><option value="reference">Reference · production view</option><option value="directed">Directed · wide flight / close ground</option></select><p>Load infantry at your starting position (hold LOAD/C); fly east, land and engage the patrol. Take off and deploy near the west side of motor pool B (x −5, z 0). Capture and connect B. Down/redeploy can be observed in combat or explicitly injected below. Automatic production and enemy ace are disabled for this fixture only.</p><div class="f0-checks" id="f0-checks">${F0_CHECKS.map(([id,label])=>`<div class="f0-check" data-f0-event="${id}" data-done="false"><span>${label}</span><b>—</b></div>`).join('')}</div><p id="f0-summary" role="status"></p><div class="f0-actions"><button id="f0-resume" type="button">ENTER FIELD</button><button id="f0-down" type="button">Inject down</button><button id="f0-reset" type="button">Reset fixture</button><button id="f0-copy" type="button">Copy evidence</button></div><p id="f0-copy-feedback" role="status"></p><textarea id="f0-report" aria-label="F0 evidence JSON" readonly hidden></textarea><a href="./campaign-development.html#foundation">Development record</a>`;
  el('panel').querySelector('.labQuick')!.insertAdjacentElement('beforebegin',box);
  const viewSelect=el<HTMLSelectElement>('f0-view');viewSelect.value=f0View;
  el('cameraStyle').closest('label')!.hidden=true;
  viewSelect.onchange=()=>{f0View=viewSelect.value==='directed'?'directed':'reference';f0ViewHistory.push({at:Math.round(match.elapsed*100)/100,view:f0View});const url=new URL(location.href);url.searchParams.set('view',f0View);history.replaceState(history.state,'',url);for(const a of box.querySelectorAll<HTMLAnchorElement>('.f0-links a')){const link=new URL(a.href);link.searchParams.set('view',f0View);a.href=link.href;}f0Render();};
  el('f0-resume').onclick=()=>{setPanel(false);if(game.dataset.layout==='touch'&&autoImmersive&&!autoAttempted){autoAttempted=true;void launchImmersive(true);}};
  el('f0-down').onclick=()=>{if(match.outcome!=='playing'||combat.hp<=0||!f0Probe!.has('field-entry'))return;f0Probe!.injectDown();combat.damagePlayer(combat.hp);setPanel(false);};
  el('f0-reset').onclick=()=>{enterMode('match');setPanel(true);};
  el('labReset').onclick=()=>{enterMode('match');setPanel(true);};
  el('f0-copy').onclick=async()=>{const evidence=JSON.stringify({...battleReportData(),f0Review:{state:{position:{x:pilot.x,z:pilot.z},hp:combat.hp,enemyUnits:combat.enemies.length,actualCamera:{half,pitch:f0Pitch,fov:perspectiveCamera.fov}},viewport:{width:el('viewport').clientWidth,height:el('viewport').clientHeight},layout:game.dataset.layout,volume:battleAudio.settings.volume,soundEnabled:battleAudio.settings.enabled,audioStatus:battleAudio.status}},null,2);try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(evidence);else if(!copyReportLegacy(evidence))throw Error('Clipboard unavailable');el('f0-copy-feedback').textContent='Evidence copied';}catch{const field=el<HTMLTextAreaElement>('f0-report');field.hidden=false;field.value=evidence;field.select();el('f0-copy-feedback').textContent='Select and copy JSON below';}};
  let renderedKey='';f0Render=()=>{const probe=f0Probe!,key=probe.count+':'+probe.complete+':'+f0View+':'+(combat.hp>0)+':'+(match.outcome==='playing');game.dataset.f0Progress=String(probe.count)+'/'+F0_CHECKS.length;game.dataset.f0Complete=String(probe.complete);if(key===renderedKey)return;renderedKey=key;for(const check of probe.snapshot().checks){const row=box.querySelector<HTMLElement>(`[data-f0-event="${check.id}"]`)!;row.dataset.done=String(check.done);row.querySelector('b')!.textContent=check.done?check.evidence!.at.toFixed(1)+'s':'—';row.title=check.evidence?.detail??'';}el('f0-summary').textContent=probe.complete?'All runtime checkpoints observed · human visual/audio review remains':probe.count+' / '+F0_CHECKS.length+' runtime checkpoints';el('f0-resume').textContent=probe.has('field-entry')?'RESUME FIELD':'ENTER FIELD';el<HTMLButtonElement>('f0-down').disabled=!probe.has('field-entry')||combat.hp<=0||match.outcome!=='playing';};
  enterMode('match');setPanel(true);
 }else if(life)enterMode('match');else enterMode('playground');
 if(downReview){
 const bar=document.createElement('div');bar.id='down-review';
 for(const [label,land] of [['空中击坠',false],['机甲击毁',true]] as const){
  const button=document.createElement('button');button.textContent=label;
  button.onclick=()=>{
   if(liveSortie.active)return;
   enterMode('match');if(land)transform();
   reviewDelay=land?1.45:.85;
  };
  bar.append(button);
 }
 const close=document.createElement('button');close.textContent='近看';
 close.onclick=()=>{reviewClose=!reviewClose;close.textContent=reviewClose?'全景':'近看';};
 bar.append(close);
 game.append(bar);scope.own(()=>bar.remove());
}
if(mechVisual.review){
 // Rehearse the actual automatic equipment and combat clocks with a single
 // stationary practice target. Keep the pilot, camera and input in place.
 mechVisual.review.run=(distance,drawSaber=false)=>{
  if(session!=='playground')return;
  setPanel(false);cancelSpecial();combat.clear();combat.cd=0;
  pendingDraw=drawSaber;
  if(distance<=combat.melee.profile.range&&!(drawSaber&&combat.equipment.ready('saber')))combat.equipment.reset();
  el('practiceNotice').textContent=playable?(distance?'BASTION · 双枪射击':'BASTION · 自由驾驶'):distance>combat.melee.profile.range?'R4.3 · 射击':distance?'R4.3 · 拔刀横斩':'R4.3 · 自由驾驶';
  if(!ground)transform();
  if(distance>0)spawn(distance);
 };
}
// Both actual battle and VR use the same renderer and lock HUD. Prepare once
// before entering either playable scene; never perform warmup on lock input.
lockDisplay.prewarm(renderer);
if(life){
 el('statusMode').textContent='LIFELINE';
 // Only the Hub owns a campaign launch. Briefing, skip, replay and
 // checkpoint loads go straight to control without a second cinematic.
 if(scope.departureLink)beginLiveSortie(true);
 else{syncSortieMix();liveSortie.startFieldMusic();}
}else if(campaignF0){/* explicit isolated entry above */}else if(resultSample)sampleReport('victory',false);
else if(demoCargo)enterMode('match');
else if(hubRequested){for(const key of ['deploy','army','rival'])entryUrl.searchParams.delete(key);try{if(!scope.runtime)history.replaceState(history.state,'',entryUrl);}catch{}if(hubSetup)deployDeck(hubSetup.cards,hubSetup.opponent,true,rematch?.enemy);else openDeck();}
else if(entryUrl.searchParams.get('prepare')==='1'||playable&&entryUrl.searchParams.get('battle')==='1')openDeck();
else if(simRequested)beginSimulatorBuild();
scope.frame(frame);void checkUpdates(false,true);

}
