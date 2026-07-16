import { config } from '../utils/config.js';

export function calculateFinalScore(analysis) {
  const { weights } = config.scoring;
  const score =
    (analysis.relevance_score  ?? 0) * weights.relevance  +
    (analysis.learning_score   ?? 0) * weights.learning   +
    (analysis.reputation_score ?? 0) * weights.reputation +
    (analysis.level_score      ?? 0) * weights.level;
  return Math.round(score * 100) / 100;
}

export function filterAndRank(scoredJobs, excludeJobIds = []) {
  const excluded = new Set(excludeJobIds);
  return scoredJobs
    .filter(j => j.analysis?.final_score != null && j.analysis.final_score >= config.scoring.minScore)
    .filter(j => !excluded.has(j.job?.id))
    .sort((a, b) => b.analysis.final_score - a.analysis.final_score)
    .slice(0, config.scoring.topN);
}
