import { scrapeAndStore } from './scrapers/index.js';
import { analyzeJobs } from './analyzers/claude-analyzer.js';
import { filterAndRank } from './analyzers/scoring.js';
import { saveRecommendations, getTodaysTopRecommendations, getTodaysEmailedJobIds } from './database/supabase.js';
import { generateCVsForTop5 } from './generators/cv-generator.js';
import { generateLettersForTop5 } from './generators/letter-generator.js';
import { sendDailyDigest, sendErrorNotification } from './email/email-service.js';
import { logger } from './utils/logger.js';

async function cmdScrape() {
  const count = await scrapeAndStore();
  logger.info('scrape complete', { uniqueJobs: count });
}

async function cmdAnalyze() {
  const results = await analyzeJobs();

  // Exclude jobs already emailed today so the evening run gets fresh picks
  const emailedJobIds = await getTodaysEmailedJobIds();
  const scoredJobs = results.map(r => ({ job: r.job, analysis: r.analysis, analysisId: r.analysisId }));
  const topJobs = filterAndRank(scoredJobs, emailedJobIds);

  if (topJobs.length === 0) {
    logger.warn('analyze: no jobs met the scoring threshold today');
    return;
  }

  const recPayload = topJobs.map(t => ({ jobId: t.job.id, analysisId: t.analysisId }));
  await saveRecommendations(recPayload);
  logger.info('analyze complete', { recommended: topJobs.length });
}

async function cmdGenerateCVs() {
  const results = await generateCVsForTop5();
  logger.info('generate-cvs complete', { generated: results.length });
}

async function cmdGenerateLetters() {
  const results = await generateLettersForTop5();
  logger.info('generate-letters complete', { generated: results.length });
}

async function cmdSendEmail() {
  const recs = await getTodaysTopRecommendations();
  if (recs.length === 0) {
    logger.warn('send-email: no recommendations for today, skipping');
    process.exit(0);
  }
  await sendDailyDigest();
  logger.info('send-email complete');
}

async function cmdNotifyError() {
  await sendErrorNotification('Daily scan encountered an error. Check GitHub Actions logs for details.');
}

async function cmdDaily() {
  const runDate = new Date().toISOString().split('T')[0];
  logger.info('daily-scan: starting', { date: runDate });

  await cmdScrape();
  await cmdAnalyze();
  await cmdGenerateCVs();
  await cmdGenerateLetters();
  await cmdSendEmail();

  logger.info('daily-scan: complete', { date: runDate });
}

const COMMANDS = {
  'scrape':           cmdScrape,
  'analyze':          cmdAnalyze,
  'generate-cvs':     cmdGenerateCVs,
  'generate-letters': cmdGenerateLetters,
  'send-email':       cmdSendEmail,
  'notify-error':     cmdNotifyError,
  'daily':            cmdDaily,
};

const command = process.argv[2];

if (!command || !COMMANDS[command]) {
  const valid = Object.keys(COMMANDS).join(', ');
  logger.error(`Unknown command: "${command}". Valid: ${valid}`);
  process.exit(1);
}

COMMANDS[command]()
  .then(() => {
    logger.info(`Command "${command}" finished successfully`);
    process.exit(0);
  })
  .catch(err => {
    logger.error(`Command "${command}" failed`, { err: err.message, stack: err.stack });
    process.exit(1);
  });
