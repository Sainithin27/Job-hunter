import { hashJob, upsertJob } from '../database/supabase.js';
import { logger } from '../utils/logger.js';
import { scrapeArbeitnow } from './arbeitnow.js';

export async function scrapeAndStore() {
  logger.info('scraping: starting Arbeitnow API');
  const count = await scrapeArbeitnow();
  logger.info('scraping: complete', { uniqueJobs: count });
  return count;
}
