import { BaseScraper } from './base-scraper.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

const SEARCH_TERMS = ['Data Scientist', 'Machine Learning Engineer', 'AI Engineer', 'Data Analyst Werkstudent'];
const BASE_URL = 'https://www.stepstone.de';

export class StepstoneScraper extends BaseScraper {
  constructor() { super('stepstone'); }

  async scrape() {
    const jobs = [];
    await this.init();
    try {
      for (const term of SEARCH_TERMS) {
        try {
          const url = `${BASE_URL}/jobs/${encodeURIComponent(term)}?where=Deutschland`;
          await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: config.scraping.timeout });
          await this.humanDelay(1500, 3000);

          const cards = await this.page.$$('[data-at="job-item"]');
          logger.debug(`stepstone: found ${cards.length} cards for "${term}"`);

          for (const card of cards.slice(0, 15)) {
            try {
              const job = await this.extractCard(card);
              if (job) jobs.push(this.normalizeJob(job));
            } catch (_) {}
          }
        } catch (err) {
          logger.warn(`stepstone: failed for term "${term}"`, { err: err.message });
        }
        await this.humanDelay(2000, 4000);
      }
    } finally {
      await this.close();
    }
    logger.info(`stepstone: scraped ${jobs.length} jobs`);
    return jobs;
  }

  async extractCard(card) {
    const title = await card.$eval('[data-at="job-item-title"]', el => el.textContent?.trim()).catch(() => null);
    const company = await card.$eval('[data-at="job-item-company-name"]', el => el.textContent?.trim()).catch(() => null);
    const location = await card.$eval('[data-at="job-item-location"]', el => el.textContent?.trim()).catch(() => null);
    const url = await card.$eval('a[data-at="job-item-title"]', el => el.href).catch(() => null);
    if (!title || !company) return null;

    const workType = title.toLowerCase().includes('werkstudent') ? 'Werkstudent'
      : title.toLowerCase().includes('intern') ? 'Internship'
      : title.toLowerCase().includes('junior') ? 'Junior'
      : null;

    return { title, company, location, job_url: url, work_type: workType };
  }
}
