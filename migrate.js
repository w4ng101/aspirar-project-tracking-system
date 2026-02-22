// migrate.js — run with: node migrate.js YOUR_DB_PASSWORD
// Or: $env:DB_PASS="yourpassword"; node migrate.js
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const password = process.argv[2] || process.env.DB_PASS;
if (!password) {
  console.error('\nUsage:  node migrate.js YOUR_SUPABASE_DB_PASSWORD');
  console.error('    or: $env:DB_PASS="yourpassword"; node migrate.js');
  console.error('\nFind your password at:');
  console.error('  https://supabase.com/dashboard/project/ddvvfmxnpjyjnfnufgyk/settings/database');
  console.error('  → "Connection string" → "URI"  (the [YOUR-PASSWORD] part)\n');
  process.exit(1);
}

const sql = fs.readFileSync(path.join(__dirname, 'supabase-purchasing-collection-migration.sql'), 'utf8');

const client = new Client({
  connectionString: `postgresql://postgres.ddvvfmxnpjyjnfnufgyk:${encodeURIComponent(password)}@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`,
  ssl: { rejectUnauthorized: false },
});

(async () => {
  try {
    console.log('\nConnecting to Supabase...');
    await client.connect();
    console.log('Connected! Running migration...');
    await client.query(sql);
    console.log('\n✅  Migration complete! All tables created.\n');
  } catch (err) {
    console.error('\n❌  Migration failed:', err.message);
    // Try direct connection host as fallback
    if (err.message.includes('ENOTFOUND') || err.message.includes('connect')) {
      console.error('\nTrying direct connection...');
      const client2 = new Client({
        connectionString: `postgresql://postgres:${encodeURIComponent(password)}@db.ddvvfmxnpjyjnfnufgyk.supabase.co:5432/postgres`,
        ssl: { rejectUnauthorized: false },
      });
      try {
        await client2.connect();
        await client2.query(sql);
        await client2.end();
        console.log('\n✅  Migration complete via direct connection!\n');
        return;
      } catch (err2) {
        console.error('Direct connection also failed:', err2.message);
      }
    }
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
})();
