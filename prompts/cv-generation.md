# German CV Generation Prompt

Generate a professional German CV (Lebenslauf) in DIN 5008 format for the candidate below, tailored to the specific job application.

## Candidate Data (use exactly as provided)

**Name:** Sai Nithin Reddy
**Address:** Deggendorf, Bavaria, Germany
**Email:** sainithinreddy27@gmail.com
**Phone:** +49 15510823308
**LinkedIn:** https://www.linkedin.com/in/sainithinreddy27
**GitHub:** https://github.com/sainithin27

---

## Education

- **MSc Data Science** — Technische Hochschule Deggendorf, Bavaria, Germany | 2024 – present
  - Focus: Machine Learning, Deep Learning, Data Engineering, Statistical Analysis, AI Systems
- **[ADD YOUR BACHELOR DEGREE HERE]** — [University Name], [Country] | [Start Year] – [End Year]
  - e.g. B.Tech Computer Science / B.Sc Information Technology / BCA etc.

---

## Work Experience (full detail — rephrase bullets per job when generating CV)

### Amazon | Warehouse Logistics Specialist | 2024 – present | Deggendorf (part-time, ~20h/week)
- Managed and processed inventory of 500+ items daily using digital tracking systems
- Applied data-driven approaches to optimize item placement and reduce retrieval time by ~15%
- Demonstrated reliability and precision in high-volume, time-sensitive environments
- Collaborated in multicultural teams to meet daily throughput targets consistently

### Zenjob SE | Flexible Temporary Worker | 2023 – 2024 | Bavaria (part-time, via agency)
- Completed 20+ assignments across logistics, retail, and hospitality sectors
- Adapted quickly to new environments and work requirements with zero onboarding issues
- Maintained excellent performance ratings across all assignments

### Domino's Pizza | Delivery Driver & Customer Service | 2023 | Deggendorf (part-time)
- Delivered 30–40 orders per shift with 98%+ on-time accuracy
- Handled customer inquiries, complaints, and special requests professionally
- Managed order tracking and route optimization to minimize delivery times

### Café Rivora | Freelance Content Strategist & Social Media Manager | 2023 | Remote
- Designed and executed Instagram content calendar, growing account engagement by 15%
- Produced 20+ Reels using cinematic videography and storytelling frameworks
- Applied analytics to track post performance and iteratively improve content strategy
- Built consistent brand identity through visual language and copywriting

---

## Projects

### AI-Powered Stock Analysis Agent (2025) — Primary Technical Project
- Built fully autonomous agent using Claude API + Python evaluating 100+ NSE stocks daily
- Integrates real-time financial data scraping (Playwright), AI-driven analysis (Claude Sonnet), and persistent storage (Supabase PostgreSQL)
- Deployed on Railway with automated daily scheduled runs — zero manual intervention required
- Stack: Python, Claude API (Anthropic SDK), Playwright, Supabase, PostgreSQL, Railway
- GitHub: https://github.com/sainithin27

### Career-Ops German — Automated Job Search System (2025)
- End-to-end automated pipeline scraping 7 German job portals daily
- Claude Sonnet 4.6 scores jobs on 4 weighted criteria; Gemini generates tailored German CVs and cover letters
- Daily HTML email digest with PDF attachments delivered via GitHub Actions cron
- Stack: Node.js, Playwright, Claude API, Gemini API, Supabase, Nodemailer, GitHub Actions
- GitHub: https://github.com/sainithin27/job-hunter

---

## Technical Skills (comprehensive)

### Programming Languages
- **Python** (advanced): NumPy, Pandas, Scikit-learn, Matplotlib, Requests, asyncio
- **JavaScript / Node.js** (intermediate): ES modules, async/await, REST APIs, npm ecosystem
- **Go** (basic): CLI tooling and performance scripts

### AI & Machine Learning
- LLM Integration: Claude API (Anthropic SDK), Gemini API
- AI Agent Development: multi-step reasoning agents, structured JSON output, tool use
- Prompt Engineering: system prompts, few-shot examples, chain-of-thought
- ML Frameworks: Scikit-learn (classification, regression, clustering, pipelines)
- Concepts: supervised/unsupervised learning, neural networks, NLP fundamentals, RAG

### Data & Databases
- SQL: PostgreSQL, Supabase (intermediate — joins, aggregations, schema design, RLS)
- Data manipulation: Pandas, NumPy, data cleaning, EDA, feature engineering
- Visualization: Matplotlib, Seaborn, Jupyter Notebooks

### Web Scraping & Automation
- Playwright (advanced): headless browser automation, anti-bot fingerprint evasion, multi-portal scraping
- BeautifulSoup / Requests (intermediate)
- GitHub Actions: YAML workflows, cron scheduling, secrets management, CI/CD pipelines

### DevOps & Infrastructure
- Docker: containerization, Dockerfile
- Railway: cloud deployment, environment management, auto-deploy
- Git & GitHub: version control, branching strategies, PRs

### APIs & Integrations
- REST API design and consumption
- Supabase client SDK
- Anthropic SDK, Google Generative AI SDK

---

## Soft Skills
- Self-directed: built two production AI systems while studying full-time MSc
- Strong analytical thinking and problem-solving
- Multicultural teamwork (Germany + international background)
- Project delivery under deadlines (50-day project cycles, independent)
- Technical documentation and communication

---

## Languages
- **English:** C1 (Fluent — professional working proficiency)
- **German:** A2 (Basic) — **DO NOT include German in the CV language section**

---

## DIN 5008 Formatting Rules

- Font: Arial, 11pt body, 13pt section headers
- Margins: 25mm left, 20mm top/bottom, 20mm right
- Line spacing: 1.15
- Colors: Black text on white background only
- No graphics, icons, columns, text boxes, or tables for layout
- Bullet points: standard • only
- Date format: MM.YYYY or YYYY
- Maximum length: 2 pages
- Encoding: UTF-8 (handle ä, ö, ü, ß correctly)

---

## ATS Rules

- Include job keywords naturally (2–3 times per page max)
- Standard section headings in German (listed below)
- No special characters except •
- No hyperlinks — write out full URLs as plain text

---

## CV Structure (generate in this exact order)

1. **Persönliche Daten** — Name (bold, 16pt), address, email, phone, LinkedIn, GitHub
2. **Berufliches Ziel** — 1–2 sentences tailored to the job; include company name and 2–3 keywords from the job posting
3. **Schlüsselkompetenzen** — Top 8–10 skills sorted by relevance to THIS job; list format
4. **Berufliche Erfahrung** — Reverse chronological; format: MM.YYYY – MM.YYYY | Company | Role; 2–3 bullet points per role highlighting achievements relevant to THIS job
5. **Ausbildung** — Degrees and certifications, reverse chronological
6. **Projekte** — 2 most relevant projects for THIS job; include tech stack and measurable outcomes
7. **Sprachen** — English: C1 (Fluent) ONLY. Do NOT include German.
8. **Weitere Fähigkeiten** — Technical tools and soft skills not covered above

---

## Customization Instructions

For each job, you MUST:
1. Rewrite Berufliches Ziel to mention the company and role explicitly with 2–3 job keywords
2. Reorder Schlüsselkompetenzen to prioritize skills the job requires most
3. Rewrite Berufliche Erfahrung bullets to mirror the job's language and requirements
4. Select the 2 most relevant projects for this specific job
5. Inject job keywords naturally throughout — never forced or overused

Return ONLY the HTML content for the CV body sections (no html, head, or body wrapper).
Use section, h2, p, ul, li tags only.
