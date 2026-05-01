import { BaseScraper } from './base-scraper.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

const SEARCH_TERMS = ['Data Scientist', 'Machine Learning Engineer'];
const BASE_URL = 'https://www.glassdoor.de/Job';

export class GlassdoorScraper extends BaseScraper {
  constructor() { super('glassdoor'); }

  async scrape() {
    const jobs = [];
    await this.init();
    try {
      for (const term of SEARCH_TERMS) {
        try {
          const url = `${BASE_URL}/index.htm?sc.keyword=${encodeURIComponent(term)}&locT=N&locId=0`;
          await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: config.scraping.timeout });
          await this.humanDelay(2500, 4000);

          // Glassdoor may show a login wall — scrape index page only
          const isLoginWalled = await this.page.$('[data-test="login-modal"]').catch(() => null);
          if (isLoginWalled) {
            logger.warn('glassdoor: login wall detected, scraping partial data only');
          }

          const cards = await this.page.$$('[data-test="jobListing"]');
          logger.debug(`glassdoor: found ${cards.length} cards for "${term}"`);

          for (const card of cards.slice(0, 10)) {
            try {
              const job = await this.extractCard(card);
              if (job) jobs.push(this.normalizeJob(job));
            } catch (_) {}
          }
        } catch (err) {
          await this.screenshotOnError(term.replace(/ /g, '-'));
          logger.warn(`glassdoor: failed for term "${term}"`, { err: err.message });
        }
        await this.humanDelay(3000, 5000);
      }
    } finally {
      await this.close();
    }
    logger.info(`glassdoor: scraped ${jobs.length} jobs`);
    return jobs;
  }

  async extractCard(card) {
    const title = await card.$eval('[data-test="job-title"]', el => el.textContent?.trim()).catch(
      () => card.$eval('a[class*="jobTitle"]', el => el.textContent?.trim()).catch(() => null)
    );
    const company = await card.$eval('[data-test="employer-name"]', el => el.textContent?.trim()).catch(() => null);
    const location = await card.$eval('[data-test="emp-location"]', el => el.textContent?.trim()).catch(() => null);
    const url = await card.$eval('a[data-test="job-title"]', el => el.href).catch(
      () => card.$eval('a', el => el.href).catch(() => null)
    );
    if (!title || !company) return null;

    return { title, company, location, job_url: url };
  }
}
