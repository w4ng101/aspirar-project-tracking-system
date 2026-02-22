/**
 * Run once: inserts the accounting user into Supabase directly via pg.
 * Usage: node scripts/insert-accounting-user.js
 */
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

// Supabase direct connection — fill in your DB password below
// Get it from: Supabase Dashboard → Settings → Database → Connection string → URI
const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres.ddvvfmxnpjyjnfnufgyk:[YOUR-DB-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres';

async function main() {
  const client = new Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();

  // Drop old constraint
  await client.query(`ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check`);
  console.log('✓ Dropped old constraint');

  // Re-add with accounting included
  await client.query(`
    ALTER TABLE public.users
    ADD CONSTRAINT users_role_check CHECK (
      role IN ('admin','project_manager','planner','cost_engineer','qa_qc','site_engineer','client','accounting')
    )
  `);
  console.log('✓ Updated constraint');

  // Insert accounting user
  const hash = await bcrypt.hash('accounting123', 10);
  await client.query(
    `INSERT INTO public.users (username, password_hash, role)
     VALUES ($1, $2, $3)
     ON CONFLICT (username) DO UPDATE SET password_hash = $2, role = $3`,
    ['accounting', hash, 'accounting']
  );
  console.log('✓ Accounting user inserted (username: accounting / password: accounting123)');

  await client.end();
}

main().catch((err) => { console.error('Error:', err.message); process.exit(1); });
