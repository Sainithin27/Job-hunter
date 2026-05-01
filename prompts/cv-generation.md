# German CV Generation Prompt

Generate a professional German CV (Lebenslauf) in DIN 5008 format for the candidate below, tailored to the specific job application.

## Candidate Data (use exactly as provided)

**Name:** Sai Nithin
**Address:** Deggendorf, Bavaria, Germany
**Email:** sainithinreddy27@gmail.com
**Phone:** +49 15510823308
**LinkedIn:** [https://www.linkedin.com/in/sainithin27](https://www.linkedin.com/in/sainithinreddy27/)
**GitHub:** https://github.com/sainithin27

**Education:**
- MSc Data Science, Technische Hochschule Deggendorf, 2024–present
- [Add previous degree here]

**Work Experience:**
- Amazon | Warehouse Logistics Specialist | 2024–present (part-time)
- Zenjob SE | Temporary Logistics Worker | 2023–2024 (part-time)
- Domino's | Delivery & Customer Service | 2023 (part-time)
- Café Rivora | Freelance Content Strategist & Social Media | 2023

**Projects:**
- AI-Powered Stock Analysis Agent (2025): Autonomous Claude API agent evaluating 100+ NSE stocks daily, deployed on Railway with Supabase DB (Python, Playwright, Claude API)
- Career-Ops German (2025): Automated job search system with Playwright scraping, AI scoring, German CV generation (Node.js, Claude API, Gemini API)

**Technical Skills:**
- Languages: Python, JavaScript, Go
- AI/ML: Claude API, Anthropic SDK, LLM integration, AI agents, Scikit-learn
- Data: Pandas, NumPy, SQL, Supabase, PostgreSQL
- Tools: Git, Docker, GitHub Actions, Railway, Playwright, Jupyter

**Languages:**
- English: C1 (Fluent)
- German: A2 (Basic) — DO NOT include German in the CV language section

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

## ATS Rules

- Include job keywords naturally (2–3 times per page max)
- Standard section headings in German (listed below)
- No special characters except •
- No hyperlinks — write out full URLs as plain text

## CV Structure (in this exact order)

1. **Persönliche Daten** — Name (bold, 16pt), address, email, phone, LinkedIn, GitHub
2. **Berufliches Ziel** — 1–2 sentences tailored to the job; include company name and 2–3 keywords from the job posting
3. **Schlüsselkompetenzen** — Top 8–10 skills sorted by relevance to THIS job; list format
4. **Berufliche Erfahrung** — Reverse chronological; format: `MM.YYYY – MM.YYYY | Company | Role`; 2–3 bullet points per role highlighting achievements relevant to THIS job
5. **Ausbildung** — Degrees and certifications, reverse chronological
6. **Projekte** — 2 most relevant projects for THIS job; include tech stack and measurable outcomes
7. **Sprachen** — English: C1 (Fluent) ONLY. Do NOT include German.
8. **Weitere Fähigkeiten** — Technical tools and soft skills not covered above

## Customization Instructions

You will receive the job title, company name, and key requirements. You must:
1. Rewrite "Berufliches Ziel" to mention the company and role explicitly
2. Reorder "Schlüsselkompetenzen" to prioritize skills the job requires
3. Rewrite experience bullets to mirror the job's language and requirements
4. Select the 2 most relevant projects for this job
5. Add any required keywords naturally into the text

Return ONLY the HTML content for the CV body (no `<html>`, `<head>`, or `<body>` wrapper).
Use `<section>`, `<h2>`, `<p>`, `<ul>`, `<li>` tags only.
