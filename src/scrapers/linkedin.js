import { BaseScraper } from './base-scraper.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

const SEARCH_TERMS = ['Data Scientist', 'Machine Learning Engineer', 'AI Engineer Werkstudent'];
const BASE_URL = 'https://www.linkedin.com/jobs/search';

export class LinkedInScraper extends BaseScraper {
  constructor() { super('linkedin'); }

  async scrape() {
    const jobs = [];
    await this.init();
    try {
      for (const term of SEARCH_TERMS) {
        try {
          const params = new URLSearchParams({
            keywords: term,
            location: 'Germany',
            f_WT: '2',
            f_E: '1,2',
            sortBy: 'DD',
          });
          const url = `${BASE_URL}?${params}`;
          await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: config.scraping.timeout });
          await this.humanDelay(2500, 4000);

          const cards = await this.page.$$('.job-search-card');
          logger.debug(`linkedin: found ${cards.length} cards for "${term}"`);

          for (const card of cards.slice(0, 10)) {
            try {
              const job = await this.extractCard(card);
              if (job) jobs.push(this.normalizeJob(job));
            } catch (_) {}
          }
        } catch (err) {
          await this.screenshotOnError(term.replace(/ /g, '-'));
          logger.warn(`linkedin: failed for term "${term}"`, { err: err.message });
        }
        await this.humanDelay(3000, 5000);
      }
    } finally {
      await this.close();
    }
    logger.info(`linkedin: scraped ${jobs.length} jobs`);
    return jobs;
  }

  async extractCard(card) {
    const title = await card.$eval('.base-search-card__title', el => el.textContent?.trim()).catch(() => null);
    const company = await card.$eval('.base-search-card__subtitle', el => el.textContent?.trim()).catch(() => null);
    const location = await card.$eval('.job-search-card__location', el => el.textContent?.trim()).catch(() => null);
    const url = await card.$eval('a.base-card__full-link', el => el.href).catch(() => null);
    const postedDate = await card.$eval('time', el => el.getAttribute('datetime')).catch(() => null);
    if (!title || !company) return null;

    const workType = title.toLowerCase().includes('werkstudent') ? 'Werkstudent'
      : title.toLowerCase().includes('intern') ? 'Internship'
      : title.toLowerCase().includes('junior') ? 'Junior' : null;

    return { title, company, location, job_url: url, posted_date: postedDate, work_type: workType };
  }
}
