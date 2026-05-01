import { BaseScraper } from './base-scraper.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

const SEARCH_TERMS = ['Data Scientist', 'Machine Learning', 'AI Engineer', 'Werkstudent Data'];
const BASE_URL = 'https://joblift.de';

export class JobliftScraper extends BaseScraper {
  constructor() { super('joblift'); }

  async scrape() {
    const jobs = [];
    await this.init();
    try {
      for (const term of SEARCH_TERMS) {
        try {
          const url = `${BASE_URL}/jobs/${encodeURIComponent(term.replace(/ /g, '-'))}/Deutschland`;
          await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: config.scraping.timeout });
          await this.humanDelay(1500, 2500);

          const cards = await this.page.$$('article.job-item, [class*="JobItem"], li[class*="job"]');
          logger.debug(`joblift: found ${cards.length} cards for "${term}"`);

          for (const card of cards.slice(0, 15)) {
            try {
              const job = await this.extractCard(card);
              if (job) jobs.push(this.normalizeJob(job));
            } catch (_) {}
          }
        } catch (err) {
          logger.warn(`joblift: failed for term "${term}"`, { err: err.message });
        }
        await this.humanDelay(2000, 3000);
      }
    } finally {
      await this.close();
    }
    logger.info(`joblift: scraped ${jobs.length} jobs`);
    return jobs;
  }

  async extractCard(card) {
    const title = await card.$eval('h2, h3, [class*="title"]', el => el.textContent?.trim()).catch(() => null);
    const company = await card.$eval('[class*="company"], [class*="employer"]', el => el.textContent?.trim()).catch(() => null);
    const location = await card.$eval('[class*="location"], [class*="city"]', el => el.textContent?.trim()).catch(() => null);
    const url = await card.$eval('a', el => el.href).catch(() => null);
    if (!title || !company) return null;

    const workType = title.toLowerCase().includes('werkstudent') ? 'Werkstudent'
      : title.toLowerCase().includes('praktik') || title.toLowerCase().includes('intern') ? 'Internship'
      : title.toLowerCase().includes('junior') ? 'Junior' : null;

    return { title, company, location, job_url: url, work_type: workType };
  }
}
