// Campaign state: scrip, grades, unlocks, logbook, and the grade maths.
// A sortie grade comes from time against par, hull kept, and precision
// points the objectives paid. First completion pays full scrip, a replay
// pays a small practice fee so the hangar cannot be farmed in one place.
import { SORTIES, CHAINS, chainSorties } from './sorties.js';
import { createStats } from './feats.js';

export function createCampaign() {
  return {
    scrip: 40, // enough for one small refit before the first sortie ends
    refits: [],
    grades: {}, // sortieId -> { grade, score, time }
    feats: [],
    stats: createStats(),
    totalScore: 0,
    finished: false,
  };
}
export function isUnlocked(campaign, index) {
  if (index <= 0) return true;
  return Boolean(campaign.grades[SORTIES[index - 1].id]);
}
export function nextSortieIndex(campaign) {
  const i = SORTIES.findIndex((s) => !campaign.grades[s.id]);
  return i === -1 ? SORTIES.length - 1 : i;
}
export function chainsCompleted(campaign) {
  return CHAINS.filter((chain) =>
    chainSorties(chain.id).every((s) => campaign.grades[s.id])).length;
}
export function gradeForRun(sortie, run) {
  const timeBonus = Math.max(0, Math.round((sortie.par - run.elapsed) * 2));
  const hullBonus = Math.round(run.hullKept * 2);
  const cargoBonus = sortie.fragile ? Math.round(run.cargo * 1.5) : 0;
  const score = run.precision + timeBonus + hullBonus + cargoBonus;
  const parScore = sortie.steps.length * 220 + 320;
  const ratio = score / parScore;
  let grade = ratio >= 1.05 ? 'S' : ratio >= 0.82 ? 'A' : ratio >= 0.58 ? 'B' : 'C';
  if (sortie.fragile && run.cargo <= 0 && (grade === 'S' || grade === 'A')) grade = 'B';
  return { grade, score, timeBonus, hullBonus, cargoBonus, parScore };
}
const GRADE_RANK = { C: 1, B: 2, A: 3, S: 4 };
export function completeSortie(campaign, sortie, run) {
  const result = gradeForRun(sortie, run);
  const previous = campaign.grades[sortie.id];
  const firstClear = !previous;
  const improved = previous && GRADE_RANK[result.grade] > GRADE_RANK[previous.grade];
  const gradeBonus = { S: 40, A: 25, B: 12, C: 0 }[result.grade];
  const scripEarned = firstClear ? sortie.reward + gradeBonus : improved ? 25 : 10;
  if (!previous || result.score > previous.score) {
    campaign.grades[sortie.id] = { grade: result.grade, score: result.score, time: Math.round(run.elapsed) };
  }
  campaign.scrip += scripEarned;
  campaign.totalScore = Object.values(campaign.grades).reduce((sum, g) => sum + g.score, 0);
  campaign.stats.sortiesDone = Object.keys(campaign.grades).length;
  campaign.stats.chainsDone = chainsCompleted(campaign);
  campaign.finished = campaign.stats.sortiesDone >= SORTIES.length;
  return { ...result, scripEarned, firstClear, improved };
}
export function saveCampaign(campaign) {
  try {
    window.localStorage.setItem('saltpost-campaign-v2', JSON.stringify(campaign));
  } catch (err) {
    // Storage can be blocked on some hosts. The season still plays.
  }
}
export function loadCampaign() {
  try {
    const raw = window.localStorage.getItem('saltpost-campaign-v2');
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data.scrip !== 'number' || !data.grades) return null;
    const campaign = createCampaign();
    Object.assign(campaign, data);
    campaign.stats = { ...createStats(), ...(data.stats || {}) };
    return campaign;
  } catch (err) {
    return null;
  }
}
export function seasonSummary(campaign) {
  const grades = Object.values(campaign.grades);
  return {
    done: grades.length,
    of: SORTIES.length,
    sGrades: grades.filter((g) => g.grade === 'S').length,
    totalScore: campaign.totalScore,
    feats: campaign.feats.length,
    refits: campaign.refits.length,
  };
}
