import { BaseScraper } from './base-scraper.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

const BASE_URL = 'https://www.honeypot.io';
const SEARCH_TERMS = ['Machine Learning', 'Data Science', 'AI'];

export class HoneypotScraper extends BaseScraper {
  constructor() { super('honeypot'); }

  async scrape() {
    // Try JSON API first (most reliable)
    const apiJobs = await this.scrapeApi();
    if (apiJobs.length > 0) {
      logger.info(`honeypot: API returned ${apiJobs.length} jobs`);
      return apiJobs;
    }

    // Fallback to HTML scraping
    return this.scrapeHtml();
  }

  async scrapeApi() {
    try {
      await this.init();
      const resp = await this.page.request.get(`${BASE_URL}/en/jobs.json?q=Machine+Learning&country=DE`, {
        headers: { 'Accept': 'application/json' },
        timeout: 15000,
      });

      if (!resp.ok()) {
        await this.close();
        return [];
      }

      const data = await resp.json();
      const jobs = (data.jobs ?? data.data ?? []).slice(0, 20).map(j =>
        this.normalizeJob({
          job_id_external: String(j.id ?? ''),
          title: j.title ?? j.name,
          company: j.company?.name ?? j.employer?.name,
          description: j.description,
          location: j.location ?? j.city,
          salary_range: j.salary ? `${j.salary.min}–${j.salary.max} ${j.salary.currency}` : null,
          remote_status: j.remote ? 'remote' : j.hybrid ? 'hybrid' : 'on-site',
          work_type: j.employment_type ?? null,
          job_url: j.url ?? `${BASE_URL}/en/jobs/${j.id}`,
        })
      );
      await this.close();
      return jobs;
    } catch (err) {
      logger.warn('honeypot: API failed, falling back to HTML', { err: err.message });
      return [];
    }
  }

  async scrapeHtml() {
    const jobs = [];
    try {
      if (!this.browser) await this.init();
      for (const term of SEARCH_TERMS) {
        try {
          const url = `${BASE_URL}/en/jobs?q=${encodeURIComponent(term)}&country=DE`;
          await this.page.goto(url, { waitUntil: 'networkidle', timeout: config.scraping.timeout });
          await this.humanDelay(2000, 3500);

          const cards = await this.page.$$('[class*="JobCard"], [class*="job-card"], article');
          for (const card of cards.slice(0, 10)) {
            try {
              const title = await card.$eval('h2, h3, [class*="title"]', el => el.textContent?.trim()).catch(() => null);
              const company = await card.$eval('[class*="company"]', el => el.textContent?.trim()).catch(() => null);
              const location = await card.$eval('[class*="location"]', el => el.textContent?.trim()).catch(() => null);
              const url2 = await card.$eval('a', el => el.href).catch(() => null);
              if (title && company) jobs.push(this.normalizeJob({ title, company, location, job_url: url2 }));
            } catch (_) {}
          }
        } catch (err) {
          logger.warn(`honeypot: HTML scrape failed for "${term}"`, { err: err.message });
        }
        await this.humanDelay(2000, 3500);
      }
    } finally {
      await this.close();
    }
    logger.info(`honeypot: scraped ${jobs.length} jobs (HTML fallback)`);
    return jobs;
  }
}
