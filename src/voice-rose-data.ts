// Listening room only. Every audition is pinned to an immutable Voice Lab draft.
export const draftCommit = 'a63889a21412c9ac2607e040a011a4ff0adf1f79';
export const recommended = 'Mix';
export const clips = [
  {
    "label": "出击许可",
    "text": "Vanguard, you're cleared for launch.",
    "R12": {
      "seconds": 2.376,
      "fits": true,
      "clean": "rehearsal-r12/op.launch-b-clean.mp3",
      "radio": "rehearsal-r12/op.launch-b-radio.mp3"
    },
    "B1": {
      "seconds": 2.448,
      "fits": true,
      "clean": "p02-r1/op.launch.b1-clean.mp3",
      "radio": "p02-r1/op.launch.b1-radio.mp3"
    },
    "B2": {
      "seconds": 2.376,
      "fits": true,
      "clean": "p02-r1/op.launch.b2-clean.mp3",
      "radio": "p02-r1/op.launch.b2-radio.mp3"
    },
    "Mix": {
      "seconds": 2.448,
      "fits": true,
      "clean": "p02-r1/op.launch.b1-clean.mp3",
      "radio": "p02-r1/op.launch.b1-radio.mp3"
    }
  },
  {
    "label": "战术简报",
    "text": "Secure the outposts. Push toward enemy HQ.",
    "R12": {
      "seconds": 3.024,
      "fits": true,
      "clean": "p01-r4/op.arrival-clean.mp3",
      "radio": "p01-r4/op.arrival-radio.mp3"
    },
    "B1": {
      "seconds": 3.312,
      "fits": true,
      "clean": "p02-r1/op.arrival.b1-clean.mp3",
      "radio": "p02-r1/op.arrival.b1-radio.mp3"
    },
    "B2": {
      "seconds": 3.744,
      "fits": false,
      "clean": "p02-r1/op.arrival.b2-clean.mp3",
      "radio": "p02-r1/op.arrival.b2-radio.mp3"
    },
    "Mix": {
      "seconds": 3.312,
      "fits": true,
      "clean": "p02-r1/op.arrival.b1-clean.mp3",
      "radio": "p02-r1/op.arrival.b1-radio.mp3"
    }
  },
  {
    "label": "总部危急",
    "text": "HQ critical. We need you back.",
    "R12": {
      "seconds": 2.856,
      "fits": true,
      "clean": "p01-r4/op.hq.critical-clean.mp3",
      "radio": "p01-r4/op.hq.critical-radio.mp3"
    },
    "B1": {
      "seconds": 2.64,
      "fits": true,
      "clean": "p02-r1/op.hq.critical.original.b1-clean.mp3",
      "radio": "p02-r1/op.hq.critical.original.b1-radio.mp3"
    },
    "B2": {
      "seconds": 2.376,
      "fits": true,
      "clean": "p02-r1/op.hq.critical.original.b2-clean.mp3",
      "radio": "p02-r1/op.hq.critical.original.b2-radio.mp3"
    },
    "Mix": {
      "seconds": 2.568,
      "fits": true,
      "clean": "p02-r2/op.hq.critical.original.b3-clean.mp3",
      "radio": "p02-r2/op.hq.critical.original.b3-radio.mp3"
    }
  },
  {
    "label": "胜利",
    "text": "Mission complete. We did it!",
    "R12": {
      "seconds": 2.136,
      "fits": true,
      "clean": "p01-r4/op.victory-clean.mp3",
      "radio": "p01-r4/op.victory-radio.mp3"
    },
    "B1": {
      "seconds": 1.632,
      "fits": true,
      "clean": "p02-r1/op.victory.b1-clean.mp3",
      "radio": "p02-r1/op.victory.b1-radio.mp3"
    },
    "B2": {
      "seconds": 2.016,
      "fits": true,
      "clean": "p02-r1/op.victory.b2-clean.mp3",
      "radio": "p02-r1/op.victory.b2-radio.mp3"
    },
    "Mix": {
      "seconds": 2.592,
      "fits": true,
      "clean": "p02-r2/op.victory.b4-clean.mp3",
      "radio": "p02-r2/op.victory.b4-radio.mp3"
    }
  },
  {
    "label": "败北",
    "text": "Mission lost. Fall back.",
    "R12": {
      "seconds": 2.616,
      "fits": true,
      "clean": "p01-r4/op.defeat-clean.mp3",
      "radio": "p01-r4/op.defeat-radio.mp3"
    },
    "B1": {
      "seconds": 1.92,
      "fits": true,
      "clean": "p02-r1/op.defeat.b1-clean.mp3",
      "radio": "p02-r1/op.defeat.b1-radio.mp3"
    },
    "B2": {
      "seconds": 2.088,
      "fits": true,
      "clean": "p02-r1/op.defeat.b2-clean.mp3",
      "radio": "p02-r1/op.defeat.b2-radio.mp3"
    },
    "Mix": {
      "seconds": 2.136,
      "fits": true,
      "clean": "p02-r2/op.defeat.b3-clean.mp3",
      "radio": "p02-r2/op.defeat.b3-radio.mp3"
    }
  }
];
export const hashes:Record<string,string> = {
  "rehearsal-r12/op.launch-b-clean.mp3": "69da7ec7ad54859a5599d63f783546577148c9d689f2e5ae31d2245ee15f919d",
  "rehearsal-r12/op.launch-b-radio.mp3": "f5e97885ba57650e53b493092ab046d34c8ddb7fe5ecad95a5165ad7f709ff02",
  "p02-r1/op.launch.b1-clean.mp3": "f4f5d4414cba73e12c5a61247aeee2c7c5915ce43d3ddd9c32dbc736328705db",
  "p02-r1/op.launch.b1-radio.mp3": "84b66790e6f711092aeb7485145da3d6e658867ce3b73925e7814a3fb1a3666e",
  "p02-r1/op.launch.b2-clean.mp3": "b3b51588e2227d0d0d8e4a1a0537622359431ce0b55a33d1fc476e7342636e91",
  "p02-r1/op.launch.b2-radio.mp3": "8fe5c9d5f91105f22d6f605b687ce6f80e63a5953d31481229030d3a13a7e1ce",
  "p01-r4/op.arrival-clean.mp3": "97ff07c400fc809865ca68c23ef28cf07d296ff5c106ea3f6f8807a6a1431fd1",
  "p01-r4/op.arrival-radio.mp3": "d1e73825de22c5f20c5ddce1dd04962dc3eff3f7294cc5a0f8fb495ece327b1d",
  "p02-r1/op.arrival.b1-clean.mp3": "58dc13288408d906f616662a1e49a7a72c3127992c8875fd2dc156a39280e730",
  "p02-r1/op.arrival.b1-radio.mp3": "3bfb40098a8156ba2216e1a4e291427bef4aca4fc15b39c52d81d989b06dd7c2",
  "p02-r1/op.arrival.b2-clean.mp3": "d6a6259d430bd02504786dbccb0ee234cdf39b8686d7a873880a01920c2d7729",
  "p02-r1/op.arrival.b2-radio.mp3": "e6ef0b07bea4064cc80e5564bd2cdd3766aeb8b55c5b8ffcb43e3fe6e3e967b7",
  "p01-r4/op.hq.critical-clean.mp3": "e94995cf2d559f1e5472f8d4bae0a41aa883c0c71e9f0d2366f820e6e0604f80",
  "p01-r4/op.hq.critical-radio.mp3": "7c1f17c95457c8e751ed961e0707008beedc0a6cb73ecefaa4f13026b877407d",
  "p02-r1/op.hq.critical.original.b1-clean.mp3": "2267c016e92d1cb1a262a750b3b98a6cb61f5b039ea54b52ab56a9a9305a0796",
  "p02-r1/op.hq.critical.original.b1-radio.mp3": "2b5892778c1590e34d32bb838f44cf2871f1fd3701bf7573fb44544e3fe19c05",
  "p02-r1/op.hq.critical.original.b2-clean.mp3": "248ac7ea961a368c577731d03ef3e7110795affdbce13f1cb3767bb4c1a3e0cd",
  "p02-r1/op.hq.critical.original.b2-radio.mp3": "2a3d6b027358b72ab7924c059101599a05822238c19db843bf960bbadb5ddca1",
  "p02-r2/op.hq.critical.original.b3-clean.mp3": "fa1fcda359e0aef07b261f29599aab308118df10b126fca45a7cd323e6eec81c",
  "p02-r2/op.hq.critical.original.b3-radio.mp3": "a192ef81153e3106f793dc4a87a672f14f3ccb2e919a5469c3b8529fb3b32019",
  "p01-r4/op.victory-clean.mp3": "7edeb2fba60566562fa5108861ad76cbddc86a5340e6e39fc1b04dabe73c98ed",
  "p01-r4/op.victory-radio.mp3": "201639e30357b16b12c30cb55c06cc36e264675a2ba50a399b13efef8dd45f8b",
  "p02-r1/op.victory.b1-clean.mp3": "6b738dcb5e690d17eafb15227a11bb4c9f22322835bdede37224ee8a0f80e8a6",
  "p02-r1/op.victory.b1-radio.mp3": "0889a9b4f10b8fffb004808f761ed6094696e48ab60d9441ed681e1a41d32883",
  "p02-r1/op.victory.b2-clean.mp3": "c501f5a4e55219011c4b48bb9dcf3995d7261f9b331912da8b9d9ed5eded5f48",
  "p02-r1/op.victory.b2-radio.mp3": "5dfe73237e13541eb00eed5236f59907547c519cfdb5257c6cf650843430e0ca",
  "p02-r2/op.victory.b4-clean.mp3": "9af4823a1965e5c7ba055ba1e57a11a100cba00b416b3a15bb437765facf0a12",
  "p02-r2/op.victory.b4-radio.mp3": "5b1d45d9a2da153bfa51025eef10b7f39984fbbe9c90a43b4284e7c69515e875",
  "p01-r4/op.defeat-clean.mp3": "4e8ecde024cab8e07bb65683113653516597b8b7489525d917aac602aac24e90",
  "p01-r4/op.defeat-radio.mp3": "1fb931f9f268796c27690901788fa6dab1320b93a9ac86533ae97f57f83b7f11",
  "p02-r1/op.defeat.b1-clean.mp3": "fd2901227197dfc0109faa9aa90cd49541dc75bb6e8314f7d76a3b02112827ff",
  "p02-r1/op.defeat.b1-radio.mp3": "51b5125fe226411e5c93f47616375e425d0006956c869ae45c6d40ce43603a27",
  "p02-r1/op.defeat.b2-clean.mp3": "4000bf4f0b16f876543ce4882007695a4860512cbde7bd967349e9308f28d4a2",
  "p02-r1/op.defeat.b2-radio.mp3": "fa7fe1f8896b7fa5d02f4329932d5b1a5847b8b22e6dabecd2ca6ca93ab68a91",
  "p02-r2/op.defeat.b3-clean.mp3": "4a612a8ba2d448bfb1f93a727f4c25e1ac4c62c3092658e01c6cff60bd63eab6",
  "p02-r2/op.defeat.b3-radio.mp3": "7b2670e7c17fb37fb7b3c442325bd21a661b8152b4b099d640fe6e891aa6081b"
};
