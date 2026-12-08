# ApplyFlow — Intelligent Job Application Management SaaS

ApplyFlow is a centralized job search workspace for college students, fresh graduates, and active professionals. It tracks job applications across 8 pipeline stages, follow-up reminders, resume versions, and pipeline analytics—backed by Next.js, TypeScript, Tailwind CSS, and Supabase PostgreSQL with Row Level Security.

## Features

- **Authentication & Profile Settings**: Supabase Auth (email/password), session middleware, and per-user career profile settings.
- **Live Workspace Dashboard**: Real-time counts (total, in progress, interviews, offers, rejected), 14-day application trends, upcoming/overdue follow-ups, and recent activity timeline.
- **Application Management**: Full CRUD with search & filtering (status, platform, work mode), job descriptions, URLs, recruiter contacts, notes, and attached resume versions.
- **Interactive Kanban Board**: Drag-and-drop cards across all 8 statuses (`Saved`, `Applied`, `Under Review`, `Assessment`, `Interview`, `Offer`, `Rejected`, `Withdrawn`) with optimistic updates and database persistence.
- **Follow-Up Reminders**: Overdue, due today, upcoming, and completed reminders linked to applications.
- **Resume Version Control**: Validated PDF/DOC/DOCX uploads (5 MB max, magic-byte & MIME checked) stored in a private Supabase Storage bucket with signed download URLs.
- **Pipeline Analytics**: Recharts visualizations for applications over time, status breakdown, platform distribution, interview conversion rate, response rate, and monthly activity.
- **Future-Ready Extension & AI Architecture**:
  - Personal SHA-256 hashed API tokens (`/api/tokens`) and confirmation-gated ingestion endpoint (`POST /api/v1/extension/applications`).
  - Clean AI service contracts (`src/lib/ai/contracts.ts`) ready for future LLM integration without simulated AI output.
- **Account & Data Deletion**: Complete account, application, and Storage file erasure via `DELETE /api/account`.

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

3. **Run the database migration**:
   Open your Supabase project's **SQL Editor** and run the full contents of `supabase/migrations/0001_initial_schema.sql`. This creates all tables, triggers, indexes, Row Level Security policies, and the private `resumes` Storage bucket.

4. **Start the development server**:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Create production build
- `npm run typecheck` — Run TypeScript compiler check
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit & security tests
