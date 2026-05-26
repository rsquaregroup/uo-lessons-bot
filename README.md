# Oxford PMO — Lessons Learned Bot

A Next.js chat application that lets project managers interrogate 327 lessons learned from 41 Oxford University projects.

## Features

- **Chat mode** — describe your project and get relevant lessons surfaced instantly
- **Document upload** — upload a business case (.docx) for automatic analysis
- **Streaming responses** — answers stream in real time
- **Contextual matching** — Claude identifies similar past projects by name, not just by category

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Add your Anthropic API key

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your key:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Get a key at [console.anthropic.com](https://console.anthropic.com).

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

1. Push this folder to a GitHub repo
2. Import the repo in [vercel.com](https://vercel.com)
3. Add `ANTHROPIC_API_KEY` as an Environment Variable in Vercel project settings
4. Deploy

## Knowledge base

The knowledge base (`lib/knowledge-base.js`) is auto-generated from `lessons_learned.json`. To regenerate it after adding new reports, re-run the extraction pipeline.

## Adding new projects

1. Add the new `.docx` report to the `Lessons Reports` folder
2. Re-run the extraction script to update `lessons_learned.json`
3. Regenerate `lib/knowledge-base.js`
4. Redeploy

## Data

| Metric | Value |
|--------|-------|
| Projects | 41 |
| Lessons | 327 |
| Categories | 23 |
| Date range | 2016–2026 |
