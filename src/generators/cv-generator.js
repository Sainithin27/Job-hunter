import { GoogleGenerativeAI } from '@google/generative-ai';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import htmlPdf from 'html-pdf-node';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { getTodaysTopRecommendations, saveCv } from '../database/supabase.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CV_PROMPT = readFileSync(join(__dirname, '../../prompts/cv-generation.md'), 'utf-8');
const CV_TEMPLATE = readFileSync(join(__dirname, '../../templates/cv-template.html'), 'utf-8');

const genAI = new GoogleGenerativeAI(config.gemini.apiKey);
const model = genAI.getGenerativeModel({ model: config.gemini.model });

const RATE_LIMIT_DELAY = 4500; // Stay under Gemini's 15 RPM free tier

function buildCvPrompt(job, analysis) {
  const keywords = [
    ...(analysis.green_flags ?? []),
    ...(analysis.skill_gaps ?? []),
  ].slice(0, 8).join(', ');

  return `${CV_PROMPT}

---
## Specific Job Application

**Company:** ${job.company}
**Role:** ${job.title}
**Location:** ${job.location ?? 'Not specified'}
**Work Type:** ${job.work_type ?? 'Not specified'}
**Key requirements from this job:** ${keywords || 'See job description'}
**Why I match (from analysis):** ${analysis.why_match ?? ''}

Job Description (excerpt):
${(job.description ?? '').slice(0, 2000)}

---
Generate the German CV body HTML sections now. Return ONLY the HTML sections, no wrapper tags.`;
}

function injectIntoTemplate(cvBody, job) {
  const date = new Date().toLocaleDateString('de-DE');
  return CV_TEMPLATE
    .replace('{{CV_BODY}}', cvBody)
    .replace(/{{NAME}}/g, 'Sai Nithin')
    .replace(/{{COMPANY}}/g, job.company)
    .replace(/{{DATE}}/g, date)
    .replace('{{EMAIL}}', config.email.fromEmail)
    .replace('{{PHONE}}', process.env.USER_PHONE ?? '+49 XXX XXXXXXX');
}

export async function generateCV(job, analysis) {
  const prompt = buildCvPrompt(job, analysis);
  const result = await model.generateContent(prompt);
  const cvBody = result.response.text();

  const html = injectIntoTemplate(cvBody, job);
  const date = new Date().toISOString().split('T')[0];
  const safeName = job.company.replace(/[^a-zA-Z0-9]/g, '_');
  const pdfPath = `/tmp/CV_German_${safeName}_${date}.pdf`;

  const pdfBuffer = await htmlPdf.generatePdf(
    { content: html },
    {
      format: 'A4',
      margin: { top: '20mm', bottom: '20mm', left: '25mm', right: '20mm' },
      printBackground: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    }
  );

  writeFileSync(pdfPath, pdfBuffer);
  logger.info(`cv-generator: generated PDF`, { company: job.company, path: pdfPath });
  return { html, pdfPath };
}

export async function generateCVsForTop5() {
  const recs = await getTodaysTopRecommendations();
  if (recs.length === 0) {
    logger.warn('cv-generator: no recommendations found for today');
    return [];
  }

  const results = [];
  for (const rec of recs) {
    try {
      const { jobs: job, job_analyses: analysis } = rec;
      const { html, pdfPath } = await generateCV(job, analysis);
      await saveCv(job.id, rec.id, html, pdfPath);
      results.push({ recId: rec.id, jobId: job.id, pdfPath });
      logger.info(`cv-generator: saved CV`, { rank: rec.rank, company: job.company });
      await new Promise(r => setTimeout(r, RATE_LIMIT_DELAY));
    } catch (err) {
      logger.error(`cv-generator: failed`, { rank: rec.rank, err: err.message });
    }
  }

  return results;
}
