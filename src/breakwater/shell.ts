import { liveFront, liveMapFrame, liveHero, liveEconomy, liveStickArt, logisticsArrow } from '../hud-clite'
import { HQ_HP, MATCH_SECONDS } from '../match'
export const shell = `<div id="frontline">
<div id="matchHud" class="cl-scope cl-front">${liveFront(HQ_HP, Math.floor(MATCH_SECONDS / 60) + ':' + String(MATCH_SECONDS % 60).padStart(2, '0'))}</div>
<span>FRONTLINE</span>
<div id="postHud" class="cl-scope cl-post-row">
</div>
<small id="dispatchFocusLabel" hidden>
</small>
<small id="frontMessage">
</small>
<small id="rivalStatus">RIVAL · LV 1</small>
</div>
<button id="minimap" aria-label="Toggle battlefield overview">
<canvas id="radar" width="450" height="280">
</canvas>${liveMapFrame()}<small>TACTICAL MAP</small>
</button>
<div id="battleAlert" role="status" aria-atomic="true" hidden>
</div>
<div id="warToast" hidden>
</div>
<div id="worldLabels" aria-hidden="true">
</div>
<div id="lockOverlay" aria-hidden="true">
</div>
<section id="heroChoices" role="dialog" aria-modal="true" aria-labelledby="choiceTitle" hidden>
<div class="choiceHead">
<strong id="choiceTitle">CHOOSE AN UPGRADE</strong>
<span id="padChoiceHelp" class="pad-help" hidden>
<span>◀ ▶ / LS</span>
<span class="pad-help-item">
<span class="pad-key" data-pad-key="A">A</span>
<span>OK</span>
</span>
<span class="pad-help-item">
<span class="pad-key" data-pad-key="B">B</span>
<span>BACK</span>
</span>
</span>
<button id="closeChoices">×</button>
</div>
<div id="choiceCards">
</div>
</section>
<div class="telemetry">
<small id="mode">FLIGHT MODE</small>
<div>
<strong id="speed">0</strong>
<span> M/S</span>
</div>
<div class="meter">
<i id="speedbar">
</i>
</div>
<span>ALT <b id="alt">5.0</b> M · <b id="fps">--</b> FPS</span>
<div class="hp">
<i id="hpbar">
</i>
</div>
<span>HP <b id="hp">150/150</b> · KILLS <b id="kills">0</b>
</span>
</div>
<div id="armyHud">
<section id="heroHud" class="cl-scope" aria-label="Hero level and experience">${liveHero(import.meta.env.BASE_URL + 'ui/clite/land.webp')}<button id="upgrade" aria-label="Choose upgrade" disabled>
<span class="hudIcon icon-level" aria-hidden="true">
</span>
<span class="legacyLabel">UPGRADE · Q</span>
<span class="pad-key pad-upgrade-key" data-pad-key="X" aria-hidden="true">X</span>
</button>
</section>
<div class="armyHeader cl-scope">
<button id="armyDetails" aria-expanded="false" aria-label="Toggle logistics details">
<span class="hudIcon icon-cargo" aria-hidden="true">
</span>
<span class="legacyLabel">DETAILS ▴</span>
</button>${liveEconomy()}<small id="forceCount">FIELD 0 / 36</small>
</div>
<div id="padArmyHelp" class="pad-help" aria-hidden="true">
<span class="pad-help-item">
<span class="pad-key" data-pad-key="Y">Y</span>
<span>ARMY</span>
</span>
<span class="pad-army-open">◀ ▶ / LS</span>
<span class="pad-army-open">
<span class="pad-help-item">
<span class="pad-key" data-pad-key="A">A</span>
<span>TOGGLE</span>
</span>
</span>
<span class="pad-army-open">
<span class="pad-help-item">
<span class="pad-key" data-pad-key="B">B</span>
<span>BACK</span>
</span>
</span>
</div>
<div id="cards" class="cl-scope">
</div>
<div class="logistics">
<div>
<small>01 · FACTORIES</small>
<div id="production">
</div>
<div class="progress">
<i id="buildProgress">
</i>
</div>
</div>
<div>
<small>02 · DEPLOYING</small>
<div id="readySlots">
</div>
<div class="progress">
<i id="loadProgress">
</i>
</div>
</div>
<div>
<small>03 · ON BOARD</small>
<div id="cargoSlots">
</div>
<div id="loadState">
</div>
</div>
</div>
<div id="armyStatus">
</div>
</div>
<div id="serviceFeedback" hidden><span id="message"></span>
</div>
<div id="stick" aria-label="Movement joystick">${liveStickArt()}<div id="knob" class="cl-knob">
</div>
</div>
<div class="actions">
<button id="load" data-key="LMB / C" aria-label="Tap to pick up one unit; hold to sweep">${logisticsArrow('load')}<small>LOAD</small>
<span class="actionState" id="action-loadState">
</span>
</button>
<button id="missile" data-key="RMB / F" aria-label="Hold to lock targets, release to launch missiles" aria-pressed="false">
<span class="hudIcon icon-missile" aria-hidden="true">
</span>
<span class="legacyGlyph" aria-hidden="true">✦</span>
<small id="missileLabel">MISSILE</small>
<span id="missileBadge" class="mobileBadge">
</span>
<span class="actionState" id="action-missileState">
</span>
</button>
<button id="drop" data-key="E" aria-label="Deploy cargo">${logisticsArrow('drop')}<small>DROP</small>
<span class="actionState" id="action-dropState">
</span>
</button>
<button id="transform" data-key="SPACE" aria-label="Land and transform" aria-pressed="false">
<span class="hudIcon icon-land" aria-hidden="true">
</span>
<span class="legacyGlyph" aria-hidden="true">⇅</span>
<small>LAND</small>
<span class="actionState" id="action-transformState">
</span>
</button>
<button id="skill" data-key="G" hidden>
<span id="skillIcon">
<span class="hudIcon icon-skill" aria-hidden="true">
</span>
<span class="legacyGlyph" aria-hidden="true">✦</span>
</span>
<small id="skillLabel">SKILL</small>
<span id="skillBadge" class="mobileBadge">
</span>
<span class="actionState" id="action-skillState">
</span>
</button>
</div>
<div class="hint" id="desktopHint">
<span>
<kbd>WASD</kbd> / <kbd>↑↓←→</kbd> Move</span>
<span>
<kbd>Space</kbd> Transform</span>
<span class="battleKeys">
<kbd>LMB / C</kbd> Load (hold) · <kbd>E</kbd> Drop · <kbd>RMB / F</kbd> Hold lock · release missile · <kbd>G</kbd> Skill · <kbd>Q</kbd> Upgrade · <kbd>1–5</kbd> Toggle units</span>
<span>
<kbd>M</kbd> Map · <kbd>Esc</kbd> Pause</span>
</div>`
