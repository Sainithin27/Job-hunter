function requireEnv(key) {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

export const config = {
  claude: {
    apiKey: requireEnv('CLAUDE_API_KEY'),
    model: 'claude-sonnet-4-6',
    maxTokens: 1024,
  },
  gemini: {
    apiKey: requireEnv('GEMINI_API_KEY'),
    model: 'gemini-1.5-flash',
  },
  supabase: {
    url: requireEnv('SUPABASE_URL'),
    key: requireEnv('SUPABASE_API_KEY'),
  },
  email: {
    fromEmail: requireEnv('FROM_EMAIL'),
    appPassword: requireEnv('GMAIL_APP_PASSWORD'),
    toEmail: requireEnv('USER_EMAIL'),
  },
  scoring: {
    minScore: parseFloat(process.env.SCORING_MIN_SCORE ?? '3.5'),
    topN: parseInt(process.env.SCORING_TOP_N ?? '5', 10),
    weights: { relevance: 0.40, learning: 0.30, reputation: 0.20, level: 0.10 },
  },
  scraping: {
    headless: true,
    timeout: 30000,
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    retryAttempts: 3,
  },
  logging: {
    level: process.env.LOG_LEVEL ?? 'info',
  },
};
