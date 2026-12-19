// Twelve hangar refits, bought once with scrip earned on sorties.
// Every refit changes a number the flight model or an objective test
// actually reads. The hangar screen shows the same effect text, so what
// the player buys is what the code does.
export const REFITS = [
  { id: 'engine', name: 'Tuned engine', cost: 70, effect: 'Top speed 148 to 164 kt', apply: (p) => { p.maxSpeedKt += 16; } },
  { id: 'tank', name: 'Long tank', cost: 60, effect: 'Fuel tank 100 to 135, burn down 15%', apply: (p) => { p.fuelCap += 35; p.fuelBurn *= 0.85; } },
  { id: 'hull', name: 'Reinforced hull', cost: 65, effect: 'Landing damage down 35%', apply: (p) => { p.damageScale *= 0.65; } },
  { id: 'prop', name: 'Climb propeller', cost: 55, effect: 'Climb and acceleration up 25%', apply: (p) => { p.climbScale *= 1.25; p.accelScale *= 1.25; } },
  { id: 'flaps', name: 'Barn door flaps', cost: 50, effect: 'Stall speed 46 to 38 kt', apply: (p) => { p.stallSpeedKt -= 8; } },
  { id: 'wing', name: 'Light wing', cost: 55, effect: 'Roll answer up 30%', apply: (p) => { p.rollScale *= 1.3; } },
  { id: 'radio', name: 'Tower radio', cost: 45, effect: 'Exact target range and gust calls', apply: (p) => { p.radio = true; } },
  { id: 'lamps', name: 'Landing lamps', cost: 50, effect: 'Night fog thins, strip lights reach further', apply: (p) => { p.lampRange = 1; p.fogScale *= 0.55; } },
  { id: 'tundra', name: 'Tundra tyres', cost: 45, effect: 'Rough field damage down 60%', apply: (p) => { p.roughScale *= 0.4; } },
  { id: 'nets', name: 'Cargo nets', cost: 40, effect: 'Fragile cargo damage halved', apply: (p) => { p.cargoScale *= 0.5; } },
  { id: 'chute', name: 'Steady parachute', cost: 45, effect: 'Mail sack drift down 45%', apply: (p) => { p.dropDrift *= 0.55; } },
  { id: 'lens', name: 'Long camera lens', cost: 45, effect: 'Photo range 420 to 640 m', apply: (p) => { p.photoRadius = 640; } },
];

export function baseParams() {
  return {
    maxSpeedKt: 148, stallSpeedKt: 46, fuelCap: 100, fuelBurn: 1,
    damageScale: 1, roughScale: 1, climbScale: 1, accelScale: 1,
    rollScale: 1, cargoScale: 1, dropDrift: 1, photoRadius: 420,
    fogScale: 1, lampRange: 0, radio: false,
  };
}
export function refitParams(owned) {
  const params = baseParams();
  for (const refit of REFITS) {
    if (owned.includes(refit.id)) refit.apply(params);
  }
  return params;
}
export function buyRefit(campaign, refit) {
  if (campaign.refits.includes(refit.id)) return { ok: false, reason: 'Already fitted' };
  if (campaign.scrip < refit.cost) return { ok: false, reason: `Needs ${refit.cost} scrip` };
  campaign.scrip -= refit.cost;
  campaign.refits.push(refit.id);
  campaign.stats.refitsOwned = campaign.refits.length;
  return { ok: true, reason: `${refit.name} fitted` };
}
export function paramsSummary(params) {
  return [
    `Top speed ${params.maxSpeedKt} kt`,
    `Stall ${params.stallSpeedKt} kt`,
    `Tank ${params.fuelCap}`,
    `Photo range ${params.photoRadius} m`,
  ];
}
