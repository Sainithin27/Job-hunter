import { hashJob, upsertJob } from '../database/supabase.js';
import { logger } from '../utils/logger.js';
import { scrapeArbeitnow } from './arbeitnow.js';

export async function scrapeAndStore() {
  logger.info('scraping: starting Arbeitnow API');
  const count = await scrapeArbeitnow();
  logger.info('scraping: complete', { uniqueJobs: count });
  return count;
}

const SCRAPERS = [
  // LinkedInScraper,   // blocks bots
  StepstoneScraper,
  // IndeedScraper,     // blocks bots
  // XingScraper,       // requires login
  // GlassdoorScraper,  // blocks bots
  JobliftScraper,
  HoneypotScraper,
];

export async function scrapeAndStore() {
  logger.info('scraping: starting all portals');
  const allJobs = [];

  for (const ScraperClass of SCRAPERS) {
    const scraper = new ScraperClass();
    try {
      const jobs = await scraper.scrape();
      allJobs.push(...jobs);
      logger.info(`scraping: ${scraper.name} complete`, { count: jobs.length });
    } catch (err) {
      logger.error(`scraping: ${scraper.name} failed`, { err: err.message });
    }
  }

  logger.info(`scraping: total raw jobs`, { count: allJobs.length });

  // Deduplicate by title+company hash
  const seen = new Set();
  const unique = [];
  for (const job of allJobs) {
    if (!job.title || !job.company) continue;
    const hash = hashJob(job.title, job.company);
    if (!seen.has(hash)) {
      seen.add(hash);
      unique.push({ ...job, job_hash: hash });
    }
  }

  logger.info(`scraping: unique jobs after deduplication`, { count: unique.length });

  // Upsert all unique jobs (ON CONFLICT DO NOTHING)
  for (const job of unique) {
    await upsertJob(job);
  }

  logger.info('scraping: all jobs saved to database');
  return unique.length;
}
