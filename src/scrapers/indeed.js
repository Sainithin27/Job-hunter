import { BaseScraper } from './base-scraper.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

const SEARCH_TERMS = ['Data Scientist', 'Machine Learning', 'AI Engineer', 'Werkstudent Data'];
const BASE_URL = 'https://de.indeed.com';

export class IndeedScraper extends BaseScraper {
  constructor() { super('indeed'); }

  async scrape() {
    const jobs = [];
    await this.init();
    try {
      for (const term of SEARCH_TERMS) {
        try {
          const url = `${BASE_URL}/jobs?q=${encodeURIComponent(term)}&l=Deutschland&lang=de`;
          await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: config.scraping.timeout });
          await this.humanDelay(2000, 3500);

          const cards = await this.page.$$('.job_seen_beacon');
          logger.debug(`indeed: found ${cards.length} cards for "${term}"`);

          for (const card of cards.slice(0, 15)) {
            try {
              const job = await this.extractCard(card);
              if (job) jobs.push(this.normalizeJob(job));
            } catch (_) {}
          }

          // Also try to parse ld+json structured data
          const structured = await this.extractStructuredData();
          jobs.push(...structured);

        } catch (err) {
          logger.warn(`indeed: failed for term "${term}"`, { err: err.message });
        }
        await this.humanDelay(2000, 4000);
      }
    } finally {
      await this.close();
    }
    logger.info(`indeed: scraped ${jobs.length} jobs`);
    return jobs;
  }

  async extractCard(card) {
    const title = await card.$eval('.jobTitle span', el => el.textContent?.trim()).catch(() => null);
    const company = await card.$eval('[data-testid="company-name"]', el => el.textContent?.trim()).catch(() => null);
    const location = await card.$eval('[data-testid="text-location"]', el => el.textContent?.trim()).catch(() => null);
    const salary = await card.$eval('.metadata.salary-snippet-container', el => el.textContent?.trim()).catch(() => null);
    const link = await card.$eval('a.jcs-JobTitle', el => el.href).catch(() => null);
    if (!title || !company) return null;

    const workType = title.toLowerCase().includes('werkstudent') ? 'Werkstudent'
      : title.toLowerCase().includes('praktik') ? 'Internship'
      : title.toLowerCase().includes('junior') ? 'Junior' : null;

    return { title, company, location, salary_range: salary, job_url: link, work_type: workType };
  }

  async extractStructuredData() {
    try {
      const scripts = await this.page.$$eval('script[type="application/ld+json"]', els =>
        els.map(el => el.textContent)
      );
      const jobs = [];
      for (const raw of scripts) {
        try {
          const data = JSON.parse(raw);
          if (data['@type'] === 'JobPosting') {
            jobs.push(this.normalizeJob({
              title: data.title,
              company: data.hiringOrganization?.name,
              location: data.jobLocation?.address?.addressLocality,
              description: data.description,
              salary_range: data.baseSalary ? `${data.baseSalary.value?.minValue}–${data.baseSalary.value?.maxValue} ${data.baseSalary.currency}` : null,
              job_url: data.url,
              posted_date: data.datePosted,
              work_type: data.employmentType,
            }));
          }
        } catch (_) {}
      }
      return jobs;
    } catch (_) {
      return [];
    }
  }
}
