import { logger } from '../utils/logger.js';
import { hashJob, upsertJob } from '../database/supabase.js';

// Arbeitnow free API — no Playwright, no bot detection, real German jobs
// Docs: https://www.arbeitnow.com/api/job-board-api
const BASE_URL = 'https://www.arbeitnow.com/api/job-board-api';

const SEARCH_TERMS = [
  'AI Engineer',
  'Machine Learning',
  'Data Science',
  'Data Analyst',
  'Python Developer',
  'Werkstudent KI',
  'Werkstudent Data',
  'Praktikum KI',
  'LLM Engineer',
];

async function fetchJobs(search, page = 1) {
  const url = `${BASE_URL}?search=${encodeURIComponent(search)}&page=${page}`;
  const resp = await fetch(url, {
    headers: { 'Accept': 'application/json', 'User-Agent': 'career-ops-german/1.0' },
    signal: AbortSignal.timeout(15000),
  });
  if (!resp.ok) throw new Error(`Arbeitnow API error: ${resp.status}`);
  return resp.json();
}

function normalizeJob(job) {
  // Detect work type from tags and title
  const tags = (job.tags ?? []).map(t => t.toLowerCase());
  const title = (job.title ?? '').toLowerCase();
  let work_type = null;
  if (tags.includes('werkstudent') || title.includes('werkstudent')) work_type = 'Werkstudent';
  else if (tags.includes('internship') || title.includes('praktikum') || title.includes('intern')) work_type = 'Internship';
  else if (title.includes('junior')) work_type = 'Junior';

  return {
    job_id_external: String(job.slug ?? job.created_at ?? ''),
    title: (job.title ?? '').trim(),
    company: (job.company_name ?? '').trim(),
    description: (job.description ?? '').trim().slice(0, 8000),
    location: (job.location ?? '').trim(),
    hours_per_week: null,
    salary_range: null,
    remote_status: job.remote ? 'remote' : 'on-site',
    work_type,
    posted_date: job.created_at ? new Date(job.created_at * 1000).toISOString() : null,
    job_url: job.url ?? `https://www.arbeitnow.com/jobs/${job.slug}`,
    source_portal: 'arbeitnow',
  };
}

export async function scrapeArbeitnow() {
  logger.info('arbeitnow: starting API scrape');
  const allJobs = [];

  for (const term of SEARCH_TERMS) {
    try {
      const data = await fetchJobs(term, 1);
      const jobs = (data.data ?? []).map(normalizeJob).filter(j => j.title && j.company);
      logger.info(`arbeitnow: "${term}" → ${jobs.length} jobs`);
      allJobs.push(...jobs);
    } catch (err) {
      logger.warn(`arbeitnow: failed for "${term}"`, { err: err.message });
    }
    // Small delay between requests to be polite
    await new Promise(r => setTimeout(r, 500));
  }

  logger.info(`arbeitnow: total raw jobs`, { count: allJobs.length });

  // Deduplicate by title+company hash
  const seen = new Set();
  const unique = [];
  for (const job of allJobs) {
    const hash = hashJob(job.title, job.company);
    if (!seen.has(hash)) {
      seen.add(hash);
      unique.push({ ...job, job_hash: hash });
    }
  }

  logger.info(`arbeitnow: unique after dedup`, { count: unique.length });

  for (const job of unique) {
    await upsertJob(job);
  }

  logger.info('arbeitnow: all jobs saved');
  return unique.length;
}
