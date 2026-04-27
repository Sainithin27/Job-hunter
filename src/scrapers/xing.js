import { BaseScraper } from './base-scraper.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

const SEARCH_TERMS = ['Data Science', 'Machine Learning', 'AI Engineer'];
const BASE_URL = 'https://www.xing.com/jobs/search';

export class XingScraper extends BaseScraper {
  constructor() { super('xing'); }

  async scrape() {
    const jobs = [];
    await this.init();
    try {
      for (const term of SEARCH_TERMS) {
        try {
          const url = `${BASE_URL}?keywords=${encodeURIComponent(term)}&country=DE&employmentType=STUDENT,INTERN`;
          await this.page.goto(url, { waitUntil: 'networkidle', timeout: config.scraping.timeout });
          await this.humanDelay(2000, 3500);

          // Xing is a React SPA — scroll to trigger lazy loading
          await this.page.evaluate(() => window.scrollBy(0, 800));
          await this.humanDelay(1000, 2000);

          const cards = await this.page.$$('[data-testid="job-listing-item"]');
          logger.debug(`xing: found ${cards.length} cards for "${term}"`);

          for (const card of cards.slice(0, 10)) {
            try {
              const job = await this.extractCard(card);
              if (job) jobs.push(this.normalizeJob(job));
            } catch (_) {}
          }
        } catch (err) {
          await this.screenshotOnError(term.replace(/ /g, '-'));
          logger.warn(`xing: failed for term "${term}"`, { err: err.message });
        }
        await this.humanDelay(3000, 5000);
      }
    } finally {
      await this.close();
    }
    logger.info(`xing: scraped ${jobs.length} jobs`);
    return jobs;
  }

  async extractCard(card) {
    const title = await card.$eval('[data-testid="job-listing-title"]', el => el.textContent?.trim()).catch(
      () => card.$eval('h2, h3', el => el.textContent?.trim()).catch(() => null)
    );
    const company = await card.$eval('[data-testid="job-listing-company"]', el => el.textContent?.trim()).catch(
      () => card.$eval('[class*="company"]', el => el.textContent?.trim()).catch(() => null)
    );
    const location = await card.$eval('[data-testid="job-listing-location"]', el => el.textContent?.trim()).catch(() => null);
    const url = await card.$eval('a', el => el.href).catch(() => null);
    if (!title || !company) return null;

    return { title, company, location, job_url: url };
  }
}
