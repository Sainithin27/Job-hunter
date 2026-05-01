import nodemailer from 'nodemailer';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { getTodaysTopRecommendations, getTodaysJobCount, logEmail } from '../database/supabase.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const EMAIL_TEMPLATE = readFileSync(join(__dirname, '../../templates/email-template.html'), 'utf-8');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: config.email.fromEmail,
    pass: config.email.appPassword,
  },
});

function buildJobCard(rec, index) {
  const job = rec.jobs;
  const analysis = rec.job_analyses;
  const rank = rec.rank ?? index + 1;

  const score = analysis?.final_score?.toFixed(1) ?? '?';
  const prob = analysis?.probability_percent ?? '?';
  const whyMatch = analysis?.why_match ?? '';
  const greenFlags = (analysis?.green_flags ?? []).map(f => `<span class="tag green">✓ ${f}</span>`).join(' ');
  const redFlags = (analysis?.red_flags ?? []).map(f => `<span class="tag red">⚠ ${f}</span>`).join(' ');
  const skillGaps = (analysis?.skill_gaps ?? []).map(s => `<span class="tag gap">📚 ${s}</span>`).join(' ');

  return `
<div class="job-card">
  <div class="rank">#${rank} Match</div>
  <h2>${escapeHtml(job?.title ?? 'Unknown Role')}</h2>
  <div class="company">@ ${escapeHtml(job?.company ?? 'Unknown Company')}
    ${job?.location ? ` · ${escapeHtml(job.location)}` : ''}
    ${job?.remote_status ? ` · ${escapeHtml(job.remote_status)}` : ''}
  </div>

  <div class="score-bar">
    <div class="score-item">
      <div class="label">Match Score</div>
      <div class="value">${score}<span style="font-size:12px;font-weight:normal">/5</span></div>
    </div>
    <div class="score-item">
      <div class="label">Success Probability</div>
      <div class="value">${prob}<span style="font-size:12px;font-weight:normal">%</span></div>
    </div>
    ${job?.hours_per_week ? `<div class="score-item"><div class="label">Hours/Week</div><div class="value" style="font-size:14px">${escapeHtml(job.hours_per_week)}</div></div>` : ''}
    ${job?.salary_range ? `<div class="score-item"><div class="label">Salary</div><div class="value" style="font-size:14px">${escapeHtml(job.salary_range)}</div></div>` : ''}
  </div>

  ${whyMatch ? `<div class="why">"${escapeHtml(whyMatch)}"</div>` : ''}

  ${greenFlags ? `<div class="section-label">Green Flags</div><div class="tag-row">${greenFlags}</div>` : ''}
  ${redFlags ? `<div class="section-label">Red Flags</div><div class="tag-row">${redFlags}</div>` : ''}
  ${skillGaps ? `<div class="section-label">Skill Gaps (Learning Opportunities)</div><div class="tag-row">${skillGaps}</div>` : ''}

  <div class="btn-row">
    ${job?.job_url ? `<a href="${escapeHtml(job.job_url)}" class="btn btn-primary">View & Apply →</a>` : ''}
    <span class="btn btn-secondary">CV attached as PDF</span>
    <span class="btn btn-secondary">Cover letter attached</span>
  </div>
</div>`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildAttachments(recs) {
  const attachments = [];
  for (const rec of recs) {
    const job = rec.jobs;
    const safeName = (job?.company ?? 'Company').replace(/[^a-zA-Z0-9]/g, '_');
    const date = new Date().toISOString().split('T')[0];

    const cvPath = `/tmp/CV_German_${safeName}_${date}.pdf`;
    const letterPath = `/tmp/CoverLetter_German_${safeName}_${date}.pdf`;

    if (existsSync(cvPath)) {
      attachments.push({
        filename: `CV_German_${safeName}.pdf`,
        content: readFileSync(cvPath),
        contentType: 'application/pdf',
      });
    }
    if (existsSync(letterPath)) {
      attachments.push({
        filename: `CoverLetter_German_${safeName}.pdf`,
        content: readFileSync(letterPath),
        contentType: 'application/pdf',
      });
    }
  }
  return attachments;
}

export async function sendDailyDigest() {
  const runDate = new Date().toISOString().split('T')[0];
  const [recs, totalFound] = await Promise.all([
    getTodaysTopRecommendations(),
    getTodaysJobCount(),
  ]);

  if (recs.length === 0) {
    logger.warn('email-service: no recommendations today, skipping email');
    return;
  }

  const jobCards = recs.map((rec, i) => buildJobCard(rec, i)).join('\n');
  const avgScore = (recs.reduce((s, r) => s + (r.job_analyses?.final_score ?? 0), 0) / recs.length).toFixed(1);
  const dd = runDate.split('-').reverse().join('.');

  const html = EMAIL_TEMPLATE
    .replace('{{JOB_CARDS}}', jobCards)
    .replace(/{{DATE}}/g, dd)
    .replace('{{TOTAL_FOUND}}', String(totalFound))
    .replace('{{TOTAL_RECOMMENDED}}', String(recs.length))
    .replace('{{AVG_SCORE}}', avgScore);

  const subject = `[${dd}] ${recs.length} AI/ML Jobs Matched for You - Daily Digest`;
  const attachments = buildAttachments(recs);

  logger.info('email-service: sending digest', {
    to: config.email.toEmail,
    jobs: recs.length,
    attachments: attachments.length,
  });

  let messageId = null;
  let status = 'failed';

  try {
    const info = await transporter.sendMail({
      from: `Career-Ops German <${config.email.fromEmail}>`,
      to: config.email.toEmail,
      subject,
      html,
      attachments,
    });
    messageId = info.messageId;
    status = 'sent';
    logger.info('email-service: sent successfully', { messageId });
  } catch (err) {
    logger.error('email-service: send failed', { err: err.message });
    status = 'failed';
    throw err;
  } finally {
    await logEmail(runDate, config.email.toEmail, subject, html, messageId, status, totalFound, recs.length);
  }
}

export async function sendErrorNotification(errorMessage) {
  try {
    await transporter.sendMail({
      from: `Career-Ops German <${config.email.fromEmail}>`,
      to: config.email.toEmail,
      subject: `[Career-Ops] Daily scan failed – ${new Date().toISOString().split('T')[0]}`,
      text: `The daily job scan encountered an error:\n\n${errorMessage}\n\nCheck GitHub Actions for details.`,
    });
  } catch (err) {
    logger.error('email-service: error notification failed', { err: err.message });
  }
}
