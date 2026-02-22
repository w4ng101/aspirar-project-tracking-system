# Aspirar Project Tracking System

A full-stack **construction project tracking** web app built with **Next.js 14 (App Router)** and **Supabase**, ready to deploy on **Vercel**.

## Features

- 📊 Dashboard with project overview and progress stats
- 🏗 Project → Phase → Task hierarchy with weighted progress calculation
- 🔄 Progress rollup: task → phase → project (auto-recalculated on every update)
- ✏️ Add / delete phases and tasks inline
- 📱 Responsive layout with sidebar navigation

---

## Tech Stack

| Layer       | Technology                 |
|-------------|----------------------------|
| Framework   | Next.js 14 (App Router)    |
| Database    | Supabase (PostgreSQL)      |
| Styling     | Tailwind CSS               |
| Deployment  | Vercel                     |

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run `supabase/migrations/001_initial.sql`.
3. Copy your URL and keys from **Project Settings → API**.

### 3. Configure environment variables

```bash
cp .env.example .env.local
# then fill in the values
```

### 4. Run locally

```bash
npm run dev
# open http://localhost:3000
```

---

## Deploy to Vercel

1. Push to GitHub.
2. Import at [vercel.com/new](https://vercel.com/new).
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Click **Deploy**.

Or via CLI:

```bash
npx vercel --prod
```

---

## Progress Formula

```
Phase progress   = Σ (task.weight / totalWeight) × task.progress
Project overall  = Σ (phase.weight / totalWeight) × phase.progress
```
