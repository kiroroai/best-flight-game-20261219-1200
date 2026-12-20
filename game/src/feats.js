// Twenty-four feats in the logbook. Each one checks a counter that real
// gameplay events increment in main.js: rings threaded, sacks landed,
// photographs taken, landings judged. Nothing here unlocks from a menu.
export const FEATS = [
  { id: 'first-flight', name: 'First Flight', how: 'Take off once', check: (s) => s.takeoffs >= 1 },
  { id: 'ring-runner', name: 'Ring Runner', how: 'Thread 3 rings', check: (s) => s.rings >= 3 },
  { id: 'dead-centre', name: 'Dead Centre', how: 'Thread a ring within 25 m of centre', check: (s) => s.ringCentres >= 1 },
  { id: 'postman', name: 'Postman', how: 'Land 2 mail sacks', check: (s) => s.drops >= 2 },
  { id: 'on-the-flag', name: 'On the Flag', how: 'Drop a sack right on the flag', check: (s) => s.bullseyes >= 1 },
  { id: 'greased', name: 'Greased It On', how: 'Land with a greased touchdown', check: (s) => s.greased >= 1 },
  { id: 'storm-hand', name: 'Storm Hand', how: 'Land in the squall front', check: (s) => s.stormLandings >= 1 },
  { id: 'night-owl', name: 'Night Owl', how: 'Land in the night fog front', check: (s) => s.nightLandings >= 1 },
  { id: 'low-and-tidy', name: 'Low and Tidy', how: 'Clear 3 low gates', check: (s) => s.lowGates >= 3 },
  { id: 'gentle-hands', name: 'Gentle Hands', how: 'Deliver fragile cargo above 85%', check: (s) => s.fragileIntact >= 1 },
  { id: 'camera-ship', name: 'Camera Ship', how: 'Take 3 photographs', check: (s) => s.photos >= 3 },
  { id: 'keeper-aboard', name: 'Keeper Aboard', how: 'Complete a rescue pickup', check: (s) => s.pickups >= 1 },
  { id: 'dead-stick', name: 'Dead Stick', how: 'Land the dead engine sortie', check: (s) => s.glideLandings >= 1 },
  { id: 'stall-recovery', name: 'Stall Recovery', how: 'Recover from 2 stalls', check: (s) => s.stallRecoveries >= 2 },
  { id: 'high-pan', name: 'High Pan', how: 'Reach 400 m altitude', check: (s) => s.maxAlt >= 400 },
  { id: 'fumes', name: 'On Fumes', how: 'Land with under 12 fuel', check: (s) => s.fumeLandings >= 1 },
  { id: 'chain-done', name: 'Chain Complete', how: 'Finish one island chain', check: (s) => s.chainsDone >= 1 },
  { id: 'half-season', name: 'Half Season', how: 'Finish 7 sorties', check: (s) => s.sortiesDone >= 7 },
  { id: 'hangar-regular', name: 'Hangar Regular', how: 'Fit 6 refits', check: (s) => s.refitsOwned >= 6 },
  { id: 'ring-veteran', name: 'Ring Veteran', how: 'Thread 10 rings in the season', check: (s) => s.rings >= 10 },
  { id: 'sack-master', name: 'Sack Master', how: 'Land 4 mail sacks on flags', check: (s) => s.drops >= 4 },
  { id: 'three-chains', name: 'Three Chains', how: 'Finish three island chains', check: (s) => s.chainsDone >= 3 },
  { id: 'full-bench', name: 'Full Bench', how: 'Fit all 12 refits', check: (s) => s.refitsOwned >= 12 },
  { id: 'season-ace', name: 'Season Ace', how: 'Finish all 15 sorties', check: (s) => s.sortiesDone >= 15 },
];

export function createStats() {
  return {
    takeoffs: 0, rings: 0, ringCentres: 0, drops: 0, bullseyes: 0,
    greased: 0, stormLandings: 0, nightLandings: 0, lowGates: 0,
    fragileIntact: 0, photos: 0, pickups: 0, glideLandings: 0,
    stallRecoveries: 0, maxAlt: 0, fumeLandings: 0, chainsDone: 0,
    sortiesDone: 0, refitsOwned: 0, landings: 0, crashes: 0,
  };
}
// Returns the feats newly earned by the latest stats, and records them.
export function awardFeats(campaign) {
  const fresh = [];
  for (const feat of FEATS) {
    if (!campaign.feats.includes(feat.id) && feat.check(campaign.stats)) {
      campaign.feats.push(feat.id);
      fresh.push(feat);
    }
  }
  return fresh;
}
export function featById(id) {
  return FEATS.find((f) => f.id === id);
}
