// Deterministic screenshot poses: ?shot=cover|hangar|night|storm
// Each pose sets a real game state, then freezes on a good frame.
// The hangar pose carries mid-season progress so the refit bench,
// scrip and season count read as they do in play.
import { SORTIES } from './sorties.js';
import { refitParams } from './refits.js';

function midSeason(game) {
  game.campaign.scrip = 210;
  game.campaign.refits = ['flaps', 'radio', 'lamps'];
  game.campaign.grades = {
    'dawn-rings': { grade: 'A', score: 812, time: 138 },
    'harbour-drop': { grade: 'S', score: 640, time: 81 },
    'storm-rescue': { grade: 'B', score: 505, time: 141 },
    'low-west': { grade: 'A', score: 980, time: 164 },
    'brine-jars': { grade: 'A', score: 720, time: 178 },
  };
  game.campaign.feats = ['first-flight', 'ring-runner', 'postman', 'storm-hand', 'low-and-tidy', 'gentle-hands'];
  game.campaign.totalScore = 3657;
  game.campaign.stats.sortiesDone = 5;
  game.campaign.stats.chainsDone = 1;
  game.campaign.stats.refitsOwned = 3;
  game.params = refitParams(game.campaign.refits);
}

export function applyShot(game, name, helpers) {
  game.frozen = true;
  game.pkg = null;
  game.toast = ''; game.toastSub = '';
  if (name === 'cover') {
    helpers.prepareSortie(0);
    game.mode = 'flying';
    // Banking toward ring 1: the hoop sits whole above the lowered
    // right wing, home runway running away below, HUD and radio lit.
    Object.assign(game.plane, { x: 110, y: 100, z: -180, heading: -0.49, pitch: 0.1, bank: 0.24,
      speedKt: 97, throttle: 0.68, fuel: 96, hull: 100, vy: 2.4, airborne: true, propAngle: 0.7 });
    game.radio = SORTIES[0].radio[0];
    game.t = 3.2;
  } else if (name === 'hangar') {
    midSeason(game);
    helpers.prepareSortie(5);
    game.mode = 'hangar';
    game.tab = 'refits';
    game.selected = 0;
    game.hangarNote = 'Barn door flaps, tower radio and landing lamps fitted.';
    game.t = 5;
  } else if (name === 'night') {
    midSeason(game);
    helpers.prepareSortie(5);
    game.mode = 'flying';
    // Intercepting final to West Pan from left of centreline,
    // slipping toward it, so the island and lit strip run side-on
    // clear right of the fuselage, under the raised right wing
    // instead of hidden behind it, threshold PAPI row and LAND HERE
    // marker with them. On the PAPI slope at 580 m out: two white,
    // two red beside the threshold.
    Object.assign(game.plane, { x: -1315, y: 74, z: -45, heading: -0.1, pitch: -0.02, bank: -0.3,
      speedKt: 79, throttle: 0.46, fuel: 41, hull: 94, vy: -3.8, airborne: true, propAngle: 1.9 });
    game.radio = SORTIES[5].radio[1];
    game.toast = 'Night mail, PAPI lights ahead';
    game.toastSub = 'Two white, two red: on slope through the fog.';
    game.t = 8.4;
  } else if (name === 'storm') {
    midSeason(game);
    game.campaign.grades['night-mail'] = { grade: 'B', score: 540, time: 149 };
    game.campaign.grades['photo-recon'] = { grade: 'A', score: 1040, time: 276 };
    game.campaign.grades['gull-drop'] = { grade: 'S', score: 655, time: 88 };
    game.campaign.stats.sortiesDone = 8;
    game.campaign.totalScore = 5892;
    helpers.prepareSortie(9);
    game.mode = 'flying';
    // Intercepting final to Kelp Cay in the squall from left of
    // centreline, slipping toward it, so the island and short strip
    // run side-on clear right of the fuselage, under the raised
    // right wing instead of hidden behind it, threshold PAPI row
    // and LAND HERE marker with them. On the PAPI slope at 580 m
    // out: two white, two red beside the threshold.
    Object.assign(game.plane, { x: 1209, y: 82, z: 1818, heading: 0.05, pitch: -0.02, bank: -0.3,
      speedKt: 82, throttle: 0.48, fuel: 34, hull: 88, vy: -4.0, airborne: true, propAngle: 2.8 });
    game.radio = SORTIES[9].radio[1];
    game.toast = 'Kelp Cay short strip in the squall';
    game.toastSub = '240 metres of strip. PAPI says on slope.';
    game.t = 11.1;
  } else {
    return false;
  }
  return true;
}
