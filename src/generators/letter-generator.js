import { GoogleGenerativeAI } from '@google/generative-ai';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import htmlPdf from 'html-pdf-node';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { getTodaysTopRecommendations, saveLetter } from '../database/supabase.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LETTER_PROMPT = readFileSync(join(__dirname, '../../prompts/letter-generation.md'), 'utf-8');
const LETTER_TEMPLATE = readFileSync(join(__dirname, '../../templates/letter-template.txt'), 'utf-8');

const genAI = new GoogleGenerativeAI(config.gemini.apiKey);
const model = genAI.getGenerativeModel({ model: config.gemini.model });

const RATE_LIMIT_DELAY = 4500;

function buildLetterPrompt(job, analysis) {
  const keywords = [
    ...(analysis.green_flags ?? []),
    ...(analysis.skill_gaps ?? []),
  ].slice(0, 6).join(', ');

  return `${LETTER_PROMPT}

---
## Specific Job Application

**Company:** ${job.company}
**Role:** ${job.title}
**Location:** ${job.location ?? 'Not specified'}
**Work Type:** ${job.work_type ?? 'Not specified'}
**Key keywords to include:** ${keywords || 'AI, Machine Learning, Python, Data Science'}
**Why I match:** ${analysis.why_match ?? ''}

Job Description (excerpt):
${(job.description ?? '').slice(0, 2000)}

---
Generate the German cover letter body paragraphs only (no header, no signature block — those come from the template).
Return only the paragraph text, starting directly with the greeting "Sehr geehrte Damen und Herren,".`;
}

function injectIntoTemplate(letterBody, job) {
  const date = new Date().toLocaleDateString('de-DE');
  return LETTER_TEMPLATE
    .replace('{{LETTER_BODY}}', letterBody)
    .replace('{{COMPANY_NAME}}', job.company)
    .replace('{{COMPANY_ADDRESS}}', '')
    .replace('{{JOB_TITLE}}', job.title)
    .replace('{{DATE}}', date)
    .replace(/{{EMAIL}}/g, config.email.fromEmail)
    .replace(/{{PHONE}}/g, process.env.USER_PHONE ?? '+49 XXX XXXXXXX');
}

function textToHtml(text) {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const paragraphs = escaped.split(/\n\n+/).map(p => `<p>${p.replace(/\n/g, '<br/>')}</p>`).join('\n');
  return `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"/>
    <style>body{font-family:Arial,sans-serif;font-size:11pt;line-height:1.5;
    padding:25mm 20mm;max-width:210mm;color:#000;}p{margin-bottom:12px;}</style>
    </head><body>${paragraphs}</body></html>`;
}

export async function generateLetter(job, analysis) {
  const prompt = buildLetterPrompt(job, analysis);
  const result = await model.generateContent(prompt);
  const letterBody = result.response.text();

  const fullText = injectIntoTemplate(letterBody, job);
  const html = textToHtml(fullText);

  const date = new Date().toISOString().split('T')[0];
  const safeName = job.company.replace(/[^a-zA-Z0-9]/g, '_');
  const txtPath = `/tmp/CoverLetter_German_${safeName}_${date}.txt`;
  const pdfPath = `/tmp/CoverLetter_German_${safeName}_${date}.pdf`;

  writeFileSync(txtPath, fullText, 'utf-8');

  const pdfBuffer = await htmlPdf.generatePdf(
    { content: html },
    {
      format: 'A4',
      margin: { top: '25mm', bottom: '25mm', left: '25mm', right: '20mm' },
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    }
  );
  writeFileSync(pdfPath, pdfBuffer);

  logger.info(`letter-generator: generated`, { company: job.company, pdf: pdfPath });
  return { text: fullText, pdfPath };
}

export async function generateLettersForTop5() {
  const recs = await getTodaysTopRecommendations();
  if (recs.length === 0) {
    logger.warn('letter-generator: no recommendations found for today');
    return [];
  }

  const results = [];
  for (const rec of recs) {
    try {
      const { jobs: job, job_analyses: analysis } = rec;
      const { text, pdfPath } = await generateLetter(job, analysis);
      await saveLetter(job.id, rec.id, text, pdfPath);
      results.push({ recId: rec.id, jobId: job.id, pdfPath });
      logger.info(`letter-generator: saved`, { rank: rec.rank, company: job.company });
      await new Promise(r => setTimeout(r, RATE_LIMIT_DELAY));
    } catch (err) {
      logger.error(`letter-generator: failed`, { rank: rec.rank, err: err.message });
    }
  }

  return results;
}
