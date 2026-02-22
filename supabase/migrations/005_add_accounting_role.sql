-- Migration: Add 'accounting' to users role check constraint and insert accounting user

-- Step 1: Drop the existing role check constraint
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;

-- Step 2: Add updated constraint that includes 'accounting'
ALTER TABLE public.users
  ADD CONSTRAINT users_role_check CHECK (
    role IN (
      'admin',
      'project_manager',
      'planner',
      'cost_engineer',
      'qa_qc',
      'site_engineer',
      'client',
      'accounting'
    )
  );

-- Step 3: Insert accounting user (skip if already exists)
INSERT INTO public.users (username, password_hash, role)
VALUES (
  'accounting',
  '$2b$10$6AQfmGenyvz9Hwli7wVib.9G2737ny6iq7FN/1Yuq5BmiLKDV6Ba.',
  'accounting'
)
ON CONFLICT (username) DO NOTHING;
