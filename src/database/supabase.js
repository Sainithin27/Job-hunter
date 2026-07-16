import { createClient } from '@supabase/supabase-js';
import { createHash } from 'crypto';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';

const client = createClient(config.supabase.url, config.supabase.key);

export function hashJob(title, company) {
  return createHash('sha256')
    .update(`${title.toLowerCase()}::${company.toLowerCase()}`)
    .digest('hex');
}

export async function upsertJob(jobData) {
  const { error } = await client
    .from('jobs')
    .upsert(jobData, { onConflict: 'job_hash', ignoreDuplicates: true });
  if (error) logger.error('upsertJob failed', { error: error.message, job: jobData.title });
}

export async function saveAnalysis(jobId, analysisData) {
  const existing = await client
    .from('job_analyses')
    .select('id')
    .eq('job_id', jobId)
    .maybeSingle();
  if (existing.data) return existing.data;

  const { data, error } = await client
    .from('job_analyses')
    .insert({ job_id: jobId, ...analysisData })
    .select()
    .single();
  if (error) logger.error('saveAnalysis failed', { error: error.message });
  return data;
}

export async function saveRecommendations(recommendations) {
  const runDate = new Date().toISOString().split('T')[0];
  // Only delete unemailed ones — keep morning's already-emailed recommendations intact
  await client.from('recommendations').delete().eq('run_date', runDate).eq('emailed', false);

  const rows = recommendations.map((r, i) => ({
    job_id: r.jobId,
    analysis_id: r.analysisId,
    run_date: runDate,
    rank: i + 1,
    emailed: false,
  }));

  const { data, error } = await client
    .from('recommendations')
    .insert(rows)
    .select();
  if (error) logger.error('saveRecommendations failed', { error: error.message });
  return data ?? [];
}

export async function markRecommendationsEmailed(recIds) {
  if (!recIds?.length) return;
  const { error } = await client
    .from('recommendations')
    .update({ emailed: true })
    .in('id', recIds);
  if (error) logger.error('markRecommendationsEmailed failed', { error: error.message });
}

export async function getTodaysEmailedJobIds() {
  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await client
    .from('recommendations')
    .select('job_id')
    .eq('run_date', today)
    .eq('emailed', true);
  if (error) {
    logger.error('getTodaysEmailedJobIds failed', { error: error.message });
    return [];
  }
  return (data ?? []).map(r => r.job_id);
}

export async function saveCv(jobId, recommendationId, htmlContent, pdfPath) {
  const { data, error } = await client
    .from('cvs')
    .insert({ job_id: jobId, recommendation_id: recommendationId, html_content: htmlContent, pdf_path: pdfPath })
    .select()
    .single();
  if (error) logger.error('saveCv failed', { error: error.message });
  return data;
}

export async function saveLetter(jobId, recommendationId, textContent, pdfPath) {
  const { data, error } = await client
    .from('cover_letters')
    .insert({ job_id: jobId, recommendation_id: recommendationId, text_content: textContent, pdf_path: pdfPath })
    .select()
    .single();
  if (error) logger.error('saveLetter failed', { error: error.message });
  return data;
}

export async function logEmail(runDate, recipient, subject, htmlPayload, messageId, status, jobsFound, jobsRecommended) {
  const { error } = await client.from('email_logs').insert({
    run_date: runDate,
    recipient,
    subject,
    html_payload: htmlPayload,
    sendgrid_message_id: messageId,
    status,
    jobs_found_count: jobsFound,
    jobs_recommended_count: jobsRecommended,
  });
  if (error) logger.error('logEmail failed', { error: error.message });
}

export async function getTodaysUnanalyzedJobs() {
  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await client
    .from('jobs')
    .select('*, job_analyses(id)')
    .gte('created_at', `${today}T00:00:00Z`)
    .lte('created_at', `${today}T23:59:59Z`);
  if (error) {
    logger.error('getTodaysUnanalyzedJobs failed', { error: error.message });
    return [];
  }
  return (data ?? []).filter(j => !j.job_analyses?.length);
}

export async function getTodaysTopRecommendations() {
  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await client
    .from('recommendations')
    .select(`
      id, rank,
      jobs ( id, title, company, location, hours_per_week, salary_range, remote_status, work_type, job_url ),
      job_analyses ( final_score, probability_percent, skill_gaps, why_match, red_flags, green_flags, recommendation )
    `)
    .eq('run_date', today)
    .eq('emailed', false)
    .order('rank');
  if (error) {
    logger.error('getTodaysTopRecommendations failed', { error: error.message });
    return [];
  }
  return data ?? [];
}

export async function getTodaysJobCount() {
  const today = new Date().toISOString().split('T')[0];
  const { count, error } = await client
    .from('jobs')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', `${today}T00:00:00Z`);
  if (error) return 0;
  return count ?? 0;
}
