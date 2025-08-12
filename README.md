# Udyam Registration Replica Assignment

## Overview

Replicates Steps 1-2 of the Udyam registration form (Aadhaar + OTP, PAN validation). Built with modern full-stack tools for scalability and responsiveness.

## Architecture

- **Frontend**: Next.js (TypeScript, Tailwind CSS, React Hook Form, Zod). Mobile-first, dynamic form rendering from `formSchema.json`.
- **Backend**: Node.js + Express (TypeScript, Prisma, Zod). PostgreSQL for storage. Mock OTP/PAN validation.
- **Scraper**: Puppeteer (TypeScript) to extract form fields.
- **Security**: Input sanitization, Helmet, CORS, mock APIs to avoid real data usage.
- **Scalability**: Monorepo, modular code, .env configs, rate limiting.
- **Best Practices**: TypeScript for type safety, Git branches for features.

## Setup

1. Clone repo: `git clone <repo-url>`
2. Install Node.js (v20+), Python (3.12+), Docker.
3. Run PostgreSQL: `docker run --name postgres-db -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres`
4. Frontend: `cd frontend`, `npm install`, `npm run dev`
5. Backend: `cd backend`, `npm install`, `npm run dev`
6. Scraper: `cd scraper`, `npm install`, `node src/scraper.js` (Phase 2)
7. Env files: See `.env.local` (frontend), `.env` (backend).

## Form Schemaa

See `formSchema.json` for detailed field structure (Aadhaar, PAN, validations).

## Next Steps

- Phase 2: Scrape form to refine schema.
- Phase 3: Build responsive UI with Tailwind, react-datepicker.
- Phase 4: Implement API and database storage.
