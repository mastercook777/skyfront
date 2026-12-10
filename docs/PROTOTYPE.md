# Skyfront prototype brief (stable)
Mobile-first landscape action RTS, 1v1 human vs AI. Player is both hero and commander: fast aircraft and ground mech, autonomous units, spatial airlift, territory economy. Simplify repetitive execution, preserve tactical choices. Producer decision: strategy lives in pre-match builds, live upgrade choices and physical battlefield actions (combat/LOAD/DROP), not a separate lane-command UI. Armies autonomously organize local advantage and respond to meaningful airlifts. Auto production/dispatch support baseline play; manual airlift should earn its value through decisive placement. Army Deck five always-available unit types; Hero Deck 12 unique cards per hero, three choices during live battle, one active slot; credits and XP separate. Target short repeatable 3–6 minute matches (7 minute cap currently). Original stylized readable blue/orange sci-fi art. No multiplayer, meta progression, monetization, extra maps or large roster before core loop is validated.

Current version, next task and known issues: [CURRENT](CURRENT.md). Topic routing: [INDEX](INDEX.md). Historical prototype brief and playtests: [2026-12-08](history/2026-12-08.md).

Current experience priority: make the existing battlefield genuinely replayable, not merely visually polished. Validate satisfying hero control, combined-arms combat, meaningful territory/logistics decisions, diverse viable tactics, AI pressure and comeback opportunities, readable mobile presentation and stable performance. The producer's gate is a battlefield people voluntarily want to play several times; developer tests alone do not establish it. Default free-flight Playground provides frictionless art/handling/effects testing; match starts explicitly.

Art direction: Japanese real robot, grounded military engineering with mecha romance (including automatic close combat). References and exclusions in modules/art-direction.md. Melee-specialized heroes are a future roster direction, not a new control scheme.

Technical/art pillar: lightweight, original procedurally generated Three.js art with code-authored rig and motion. High fidelity is welcome when justified by actual screen size and device performance. External model assets are not the default or required fallback.

## Content expansion gate
After action-led command/airlift iteration is accepted, producer wants to consider additional unit types, a second battlefield and a second distinct transforming mech. Plan each as a strategic contrast, not reskins; keep five active army slots and shared input. Do not treat this as approval to ship untested content or deferred experience screens yet.

## Deferred experience backlog (producer decision, 2026-12-10)
Do not implement until the producer accepts the repeat-play battlefield gate. Sequence below is a proposed planning order, not a committed release schedule.
- Production title and theme music: candidate Alex Morgan, Anime Opening Emotional Journey (Pixabay track 573645, user supplied). Consider title, sortie and PV; verify usage/redistribution rights and Content ID before public bundling. No music asset committed. Later battle, crisis and result music plus independent BGM volume and dialogue ducking.
- Tutorial: teach flight/ground transformation, combat, capture, logistics and hero/army decisions through play, not long menus.
- Pre-battle build: present existing Army/Hero Deck choices and equipment/loadout preparation with clear tradeoffs; do not replace live progression.
- Sortie animation and mission briefing; concise victory/defeat/return flow later.
- Character direction: original Japanese real-robot anime portraits and personalities for pilot and base operator first; commander and rival pilot later. Expression variants, no 3D character requirement. Names, casting, story and voice languages remain undecided.
- Live radio dialogue driven by actual battlefield events (sortie, capture/loss, reinforcements, low HP, rival encounters, comeback, HQ crisis, outcome), not a scripted time schedule. Priority, cooldown, deduplication, concise subtitles and non-obstructive portrait window. Pre-generated licensed or original voice assets; start with a small pilot/operator line set. Dialogue conveys actionable tactical information as well as character. Never bury critical battle cues.
