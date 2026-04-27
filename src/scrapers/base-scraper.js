import { chromium } from 'playwright';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';

export class BaseScraper {
  constructor(name) {
    this.name = name;
    this.browser = null;
    this.page = null;
  }

  async init() {
    this.browser = await chromium.launch({
      headless: config.scraping.headless,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    const ctx = await this.browser.newContext({
      userAgent: config.scraping.userAgent,
      locale: 'de-DE',
      timezoneId: 'Europe/Berlin',
      viewport: { width: 1280, height: 800 },
      extraHTTPHeaders: {
        'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      },
    });

    this.page = await ctx.newPage();

    await this.page.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
      Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
      window.chrome = { runtime: {} };
    });
  }

  async close() {
    try {
      await this.browser?.close();
    } catch (_) {}
  }

  async humanDelay(min = 800, max = 2500) {
    const ms = Math.floor(Math.random() * (max - min) + min);
    await this.page.waitForTimeout(ms);
  }

  async withRetry(fn, attempts = config.scraping.retryAttempts) {
    let lastErr;
    for (let i = 0; i < attempts; i++) {
      try {
        return await fn();
      } catch (err) {
        lastErr = err;
        if (i < attempts - 1) {
          const delay = 2000 * Math.pow(2, i);
          logger.warn(`${this.name}: retry ${i + 1}/${attempts - 1} in ${delay}ms`, { err: err.message });
          await new Promise(r => setTimeout(r, delay));
        }
      }
    }
    throw lastErr;
  }

  async screenshotOnError(label) {
    try {
      const path = `/tmp/${this.name}-${label}-error.png`;
      await this.page?.screenshot({ path, fullPage: false });
      logger.info(`${this.name}: error screenshot saved`, { path });
    } catch (_) {}
  }

  normalizeJob(raw) {
    return {
      job_id_external: raw.job_id_external ?? null,
      title: (raw.title ?? '').trim(),
      company: (raw.company ?? '').trim(),
      description: (raw.description ?? '').trim().slice(0, 8000),
      location: (raw.location ?? '').trim(),
      hours_per_week: raw.hours_per_week ?? null,
      salary_range: raw.salary_range ?? null,
      remote_status: raw.remote_status ?? null,
      work_type: raw.work_type ?? null,
      posted_date: raw.posted_date ?? null,
      job_url: raw.job_url ?? null,
      source_portal: this.name,
    };
  }

  async scrape() {
    throw new Error(`${this.name}.scrape() must be implemented`);
  }
}
