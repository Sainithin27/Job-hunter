import nodemailer from 'nodemailer';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { getTodaysTopRecommendations, getTodaysJobCount, logEmail, markRecommendationsEmailed } from '../database/supabase.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const EMAIL_TEMPLATE = readFileSync(join(__dirname, '../../templates/email-template.html'), 'utf-8');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: config.email.fromEmail,
    pass: config.email.appPassword,
  },
});

function scoreBadgeClass(score) {
  const n = parseFloat(score);
  if (n >= 4.0) return 'green';
  if (n >= 3.5) return 'amber';
  return 'red';
}

function rankClass(rank) {
  if (rank === 1) return 'rank-1';
  if (rank === 2) return 'rank-2';
  if (rank === 3) return 'rank-3';
  return '';
}

function buildFlagList(items, cssClass) {
  if (!items || items.length === 0) return '';
  const label = cssClass === 'green' ? 'Green Flags' : cssClass === 'red' ? 'Red Flags' : 'Skill Gaps (Learning)';
  const lis = items.map(f => `<li>${escapeHtml(String(f))}</li>`).join('\n    ');
  return `
  <div class="flag-section">
    <div class="flag-label ${cssClass}">${label}</div>
    <ul class="flag-list ${cssClass}">
    ${lis}
    </ul>
  </div>`;
}

function buildJobCard(rec, index) {
  const job = rec.jobs;
  const analysis = rec.job_analyses;
  const rank = rec.rank ?? index + 1;

  const score = analysis?.final_score?.toFixed(1) ?? '?';
  const prob = analysis?.probability_percent ?? '?';
  const whyMatch = analysis?.why_match ?? '';
  const badgeClass = scoreBadgeClass(score);

  const greenSection = buildFlagList(analysis?.green_flags, 'green');
  const redSection   = buildFlagList(analysis?.red_flags, 'red');
  const gapSection   = buildFlagList(analysis?.skill_gaps, 'gap');

  return `
<div class="job-card">
  <div class="card-top ${rankClass(rank)}">
    <div class="rank-label">#${rank} Match</div>
    <div class="job-title-row">
      <h2 class="job-title">${escapeHtml(job?.title ?? 'Unknown Role')}</h2>
      <span class="score-badge ${badgeClass}">${score}/5</span>
    </div>
    <div class="company-line">
      <strong>${escapeHtml(job?.company ?? 'Unknown Company')}</strong>
      ${job?.location ? ` &nbsp;·&nbsp; ${escapeHtml(job.location)}` : ''}
      ${job?.remote_status ? ` &nbsp;·&nbsp; ${escapeHtml(job.remote_status)}` : ''}
    </div>
  </div>

  <div class="score-row">
    <div class="score-cell">
      <div class="sc-label">Match Score</div>
      <div class="sc-value">${score}<span class="sc-unit">/5</span></div>
    </div>
    <div class="score-cell">
      <div class="sc-label">Success Probability</div>
      <div class="sc-value">${prob}<span class="sc-unit">%</span></div>
    </div>
    ${job?.hours_per_week ? `<div class="score-cell"><div class="sc-label">Hours/Week</div><div class="sc-value" style="font-size:15px">${escapeHtml(job.hours_per_week)}</div></div>` : ''}
    ${job?.salary_range ? `<div class="score-cell"><div class="sc-label">Salary</div><div class="sc-value" style="font-size:14px">${escapeHtml(job.salary_range)}</div></div>` : ''}
  </div>

  ${whyMatch ? `<div class="why-box">"${escapeHtml(whyMatch)}"</div>` : ''}

  ${greenSection}
  ${redSection}
  ${gapSection}

  <div class="btn-row">
    ${job?.job_url ? `<a href="${escapeHtml(job.job_url)}" class="btn btn-primary">View &amp; Apply →</a>` : ''}
    <span class="btn btn-secondary">📄 CV attached</span>
    <span class="btn btn-secondary">✉️ Cover letter attached</span>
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
    .replace(/\{\{DATE\}\}/g, dd)
    .replace(/\{\{TOTAL_FOUND\}\}/g, String(totalFound))
    .replace(/\{\{TOTAL_RECOMMENDED\}\}/g, String(recs.length))
    .replace(/\{\{TOTAL_RECOMMENDED_PLURAL\}\}/g, recs.length !== 1 ? 'es' : '')
    .replace(/\{\{AVG_SCORE\}\}/g, avgScore);

  const subject = `Sai – ${recs.length} AI/ML job${recs.length !== 1 ? 's' : ''} found for you | ${dd}`;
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
    // Mark these recommendations as emailed so evening run skips them
    await markRecommendationsEmailed(recs.map(r => r.id));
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
