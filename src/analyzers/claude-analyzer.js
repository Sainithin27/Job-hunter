import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { calculateFinalScore } from './scoring.js';
import { getTodaysUnanalyzedJobs, saveAnalysis } from '../database/supabase.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SYSTEM_PROMPT = readFileSync(join(__dirname, '../../prompts/job-analysis.md'), 'utf-8');

const client = new Anthropic({ apiKey: config.claude.apiKey });

function buildUserMessage(job) {
  return [
    `Job Title: ${job.title}`,
    `Company: ${job.company}`,
    `Location: ${job.location ?? 'Not specified'}`,
    `Work Type: ${job.work_type ?? 'Not specified'}`,
    `Hours/Week: ${job.hours_per_week ?? 'Not specified'}`,
    `Salary: ${job.salary_range ?? 'Not specified'}`,
    `Remote: ${job.remote_status ?? 'Not specified'}`,
    ``,
    `Job Description:`,
    (job.description ?? '').slice(0, 3000),
  ].join('\n');
}

function parseResponse(text) {
  const stripped = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(stripped);
}

export async function analyzeJob(job) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await client.messages.create({
        model: config.claude.model,
        max_tokens: config.claude.maxTokens,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: buildUserMessage(job) }],
      });

      const raw = response.content[0].text.trim();
      const parsed = parseResponse(raw);

      // Override final_score with our authoritative formula
      if (parsed.relevance_score != null) {
        parsed.final_score = calculateFinalScore(parsed);
      }

      return parsed;
    } catch (err) {
      if (attempt === 3) throw err;
      const delay = 2000 * Math.pow(2, attempt - 1);
      logger.warn(`claude-analyzer: retry ${attempt}/3`, { job: job.title, err: err.message, delay });
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

export async function analyzeJobs() {
  const jobs = await getTodaysUnanalyzedJobs();
  logger.info(`claude-analyzer: analyzing ${jobs.length} jobs`);

  const results = [];
  for (const job of jobs) {
    try {
      const analysis = await analyzeJob(job);

      if (analysis.recommendation === 'exclude') {
        logger.debug(`claude-analyzer: excluded`, { job: job.title, company: job.company });
        await saveAnalysis(job.id, {
          final_score: 0,
          recommendation: 'exclude',
          raw_response: analysis,
        });
        continue;
      }

      const saved = await saveAnalysis(job.id, {
        relevance_score: analysis.relevance_score,
        learning_score: analysis.learning_score,
        reputation_score: analysis.reputation_score,
        level_score: analysis.level_score,
        final_score: analysis.final_score,
        probability_percent: analysis.probability_percent,
        skill_gaps: analysis.skill_gaps,
        why_match: analysis.why_match,
        red_flags: analysis.red_flags,
        green_flags: analysis.green_flags,
        recommendation: analysis.recommendation,
        raw_response: analysis,
      });

      results.push({ job, analysis, analysisId: saved?.id });
      logger.debug(`claude-analyzer: scored`, { job: job.title, score: analysis.final_score });

      // Polite pause between Claude calls
      await new Promise(r => setTimeout(r, 1000));
    } catch (err) {
      logger.error(`claude-analyzer: failed for job`, { job: job.title, err: err.message });
    }
  }

  logger.info(`claude-analyzer: complete`, { analyzed: results.length, total: jobs.length });
  return results;
}
