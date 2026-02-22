# Construction Project Tracking System (Next.js + Supabase)

This document outlines a Vercel-friendly architecture using **Next.js + Supabase** for tracking construction projects with phases, tasks, and progress calculation.

---

## 🏗 Architecture (Vercel + Supabase)

```
[ Browser ]
    |
    v
[ Next.js (Vercel) Frontend & API Routes ]
    |
    v
[ Supabase ]
    |---- PostgreSQL Database
    |---- Authentication
    |---- Storage (images)
    |---- Real-time (optional)
```

Benefits:
- Serverless and scalable
- Free-tier friendly
- Minimal infrastructure
- Good for MVP and production

---

## 📁 Next.js Folder Structure (Recommended)

```
/src
  /app
    /dashboard
    /projects
    /api (optional for edge logic)
  /components
    /charts
    /forms
    /layout
  /lib
    supabase.js
    progress.js
  /types
  /styles
```

Example structure:
- App Router (`/app`) for pages
- Components reusable UI
- Lib for logic and DB helpers
- Types for TypeScript safety

---

## 🗄 Database Schema (Supabase PostgreSQL)

### projects
```sql
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  client TEXT,
  location TEXT,
  start_date DATE,
  projected_end DATE,
  status TEXT,
  overall_progress NUMERIC DEFAULT 0,
  created_at TIMESTAMP DEFAULT now()
);
```

---

### phases
```sql
CREATE TABLE phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  weight NUMERIC NOT NULL,
  progress NUMERIC DEFAULT 0,
  planned_start DATE,
  planned_end DATE,
  actual_start DATE,
  actual_end DATE,
  created_at TIMESTAMP DEFAULT now()
);
```

---

### tasks
```sql
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_id UUID REFERENCES phases(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  weight NUMERIC NOT NULL,
  progress NUMERIC DEFAULT 0,
  status TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

---

### daily_reports
```sql
CREATE TABLE daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  weather TEXT,
  manpower INTEGER,
  issues TEXT,
  report_date DATE,
  created_at TIMESTAMP DEFAULT now()
);
```

---

## ⚙ Progress Calculation Functions

### Task Progress
```js
export function calculateTaskProgress(tasks) {
  if (!tasks.length) return 0;

  const total = tasks.reduce((sum, task) => {
    return sum + (task.weight * (task.progress / 100));
  }, 0);

  return parseFloat(total.toFixed(2));
}
```

Explanation:
- Each task has weight
- Progress is percentage
- Formula: weight × progress

---

### Phase Progress
```js
export function calculatePhaseProgress(tasks) {
  return calculateTaskProgress(tasks);
}
```

Phases aggregate task progress.

---

### Overall Project Progress
```js
export function calculateProjectProgress(phases) {
  if (!phases.length) return 0;

  const total = phases.reduce((sum, phase) => {
    return sum + (phase.weight * (phase.progress / 100));
  }, 0);

  return parseFloat(total.toFixed(2));
}
```

Example:
- Phase weight: 20%
- Phase progress: 50%
- Contribution: 10%

---

## 📊 Dashboard Sample Code (Next.js)

### Dashboard Component
```tsx
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { calculateProjectProgress } from '@/lib/progress';

export default function Dashboard() {
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    const fetchProjects = async () => {
      const { data } = await supabase.from('projects').select('*');
      setProjects(data || []);
    };

    fetchProjects();
  }, []);

  return (
    <div>
      <h1>Project Dashboard</h1>

      {projects.map(project => (
        <div key={project.id}>
          <h2>{project.name}</h2>
          <p>Progress: {project.overall_progress}%</p>
        </div>
      ))}
    </div>
  );
}
```

---

## 🔌 Supabase Client Setup

### lib/supabase.js
```js
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
```

Add environment variables:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

---

## 🏗 Progress Flow

1. Tasks updated →
2. Phase progress recalculated →
3. Project progress recalculated →
4. Dashboard updates

Formula chain:
```
Task → Phase → Project
```

---

## 🚀 Next Steps

If you want, I can also:
- Build full Next.js project starter
- Provide TypeScript types
- Create API routes
- Add authentication flow
- Design production-ready UI

Just tell me 👍
