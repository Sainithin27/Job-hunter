# Career-Ops German

Automated daily job search system for MSc AI/Data Science students in Germany.

**What it does every morning at 10 AM CET:**
1. Scrapes 7 German job portals (LinkedIn, Stepstone, Indeed, Xing, Glassdoor, Joblift, Honeypot)
2. Scores each job with Claude AI (Relevance 40% + Learning 30% + Reputation 20% + Level fit 10%)
3. Generates a personalized German CV (DIN 5008) + cover letter per top-5 job via Gemini
4. Sends an HTML email digest with PDFs attached

**Monthly cost:** ~€47 (Claude API ~€27 + Claude Pro €20; everything else free)

---

## Prerequisites

- Node.js 18+
- Supabase account (free tier)
- Google AI Studio API key (free)
- Anthropic API key
- Gmail account with App Password

---

## Setup

### 1. Clone & install

```bash
git clone https://github.com/sainithin27/job-hunter.git
cd job-hunter
npm install
npx playwright install chromium --with-deps
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your actual keys
```

Required values in `.env`:

| Variable | Where to get it |
|----------|----------------|
| `CLAUDE_API_KEY` | console.anthropic.com |
| `GEMINI_API_KEY` | aistudio.google.com/app/apikey |
| `SUPABASE_URL` | Supabase project → Settings → API |
| `SUPABASE_API_KEY` | Supabase project → Settings → API → `service_role` key |
| `FROM_EMAIL` | Your Gmail address |
| `GMAIL_APP_PASSWORD` | Google Account → Security → App Passwords (requires 2FA) |
| `USER_EMAIL` | Digest recipient (can be same as FROM_EMAIL) |

### 3. Initialize Supabase database

1. Go to your Supabase project → SQL Editor
2. Paste and run the contents of `src/database/schema.sql`

### 4. Personalize CV details

Edit `prompts/cv-generation.md` — fill in your actual:
- Previous degree (line ~30)
- Phone number
- Any additional work experience

### 5. Set GitHub Secrets

Go to your repo → Settings → Secrets → Actions → New repository secret:

```
CLAUDE_API_KEY
GEMINI_API_KEY
SUPABASE_URL
SUPABASE_API_KEY
FROM_EMAIL
GMAIL_APP_PASSWORD
USER_EMAIL
USER_PHONE         (optional, e.g. +49 XXX XXXXXXX)
```

---

## Running Manually

```bash
# Full daily scan (all steps in sequence)
npm run daily-scan

# Individual steps
npm run scrape:jobs       # scrape all 7 portals → Supabase
npm run analyze:jobs      # Claude AI scoring → Supabase
npm run generate:cvs      # Gemini CV generation → /tmp/*.pdf
npm run generate:letters  # Gemini cover letters → /tmp/*.pdf
npm run send:email        # compile + send digest
```

---

## Scoring Algorithm

```
final_score = (relevance × 0.40) + (learning × 0.30) + (reputation × 0.20) + (level × 0.10)
```

Jobs scoring **≥ 3.5** are recommended. Top 5 per day included in digest.

**Dealbreakers** (score = 0, excluded):
- Not AI/ML/Data Science/Data Engineering
- Requires Senior/Lead/Manager level only
- Unpaid internship
- Full-time only, no Werkstudent option

---

## GitHub Actions

The workflow runs automatically at **9 AM UTC (10 AM CET)** every day.

To test manually: GitHub → Actions → Daily Job Scan → Run workflow → check "Skip sending email" for a dry run.

On failure: error screenshots from each scraper are uploaded as artifacts, and a failure email is sent.

---

## File Structure

```
career-ops-german/
├── .github/workflows/daily-job-scan.yml   # CI/CD automation
├── src/
│   ├── scrapers/         # 7 portal scrapers + orchestrator
│   ├── analyzers/        # Claude AI scoring
│   ├── generators/       # Gemini CV + letter generation
│   ├── email/            # Gmail digest
│   ├── database/         # Supabase client + schema
│   ├── utils/            # Config + logger
│   └── index.js          # Command dispatcher
├── prompts/              # AI prompt files (edit to customize)
├── templates/            # HTML/text templates
└── .env.example          # Environment variable reference
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Scraper returns 0 jobs | Check `/tmp/[portal]-error.png` screenshot; portal may have changed selectors |
| Claude analysis fails | Verify `CLAUDE_API_KEY` is valid; check rate limits |
| Email not delivered | Verify Gmail App Password (not your regular password); check 2FA is enabled |
| PDF generation fails | Ensure `npx playwright install chromium --with-deps` ran successfully |
| Supabase errors | Verify you're using the `service_role` key (not `anon`) |
