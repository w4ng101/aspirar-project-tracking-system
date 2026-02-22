'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CheckCircle, XCircle, Loader2, Database, ExternalLink, Copy, Check, AlertTriangle, Users, ArrowRight } from 'lucide-react';

const PROJECT_REF = 'ddvvfmxnpjyjnfnufgyk';
const SQL_EDITOR_URL = `https://supabase.com/dashboard/project/${PROJECT_REF}/sql/new`;

const TABLES = ['projects', 'phases', 'tasks', 'daily_reports', 'progress_snapshots', 'users'];

type TableStatus = { table: string; exists: boolean; error?: string };

export default function SetupPage() {
  const [token, setToken] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; error?: string } | null>(null);
  const [tableStatus, setTableStatus] = useState<TableStatus[]>([]);
  const [checking, setChecking] = useState(true);
  const [copied, setCopied] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<{ success?: boolean; error?: string; accounts?: {username: string; password: string; role: string}[] } | null>(null);

  async function checkTables() {
    setChecking(true);
    try {
      const res = await fetch('/api/migrate');
      const data = await res.json();
      setTableStatus(data.tables ?? TABLES.map((t) => ({ table: t, exists: false })));
    } catch {
      setTableStatus(TABLES.map((t) => ({ table: t, exists: false })));
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => { checkTables(); }, []);

  async function runMigration() {
    if (!token.trim()) { setResult({ error: 'Please enter your Supabase Management API token.' }); return; }
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch('/api/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Migration failed');
      setResult({ success: true });
      await checkTables();
    } catch (err) {
      setResult({ error: (err as Error).message });
    } finally {
      setRunning(false);
    }
  }

  async function copySql() {
    const res = await fetch('/supabase/migrations/FULL_MIGRATION.sql').catch(() => null);
    const text = res ? await res.text() : 'See supabase/migrations/FULL_MIGRATION.sql in your project folder';
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const allTablesExist = tableStatus.length > 0 && tableStatus.every((t) => t.exists);
  const usersTableExists = tableStatus.find((t) => t.table === 'users')?.exists ?? false;
  const [copiedUsers, setCopiedUsers] = useState(false);

  const USERS_SQL = `CREATE TABLE IF NOT EXISTS public.users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin','project_manager','planner','cost_engineer','qa_qc','site_engineer','client')),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access on users"
  ON public.users FOR ALL USING (true) WITH CHECK (true);`;

  async function copyUsersSql() {
    await navigator.clipboard.writeText(USERS_SQL).catch(() => {});
    setCopiedUsers(true);
    setTimeout(() => setCopiedUsers(false), 2500);
  }

  async function seedUsers() {
    setSeeding(true);
    setSeedResult(null);
    try {
      const res = await fetch('/api/auth/seed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Seeding failed');
      setSeedResult({ success: true, accounts: data.accounts });
    } catch (err) {
      setSeedResult({ error: (err as Error).message });
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Database className="h-7 w-7 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900">Database Setup</h1>
        </div>
        <p className="text-gray-500 text-sm">Run the database migration to create all required tables in your Supabase project.</p>
      </div>

      {/* -- Table status -- */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide">Table Status</h2>
          <button onClick={checkTables} disabled={checking} className="btn-secondary text-xs">
            {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Refresh'}
          </button>
        </div>
        <div className="space-y-2">
          {TABLES.map((t) => {
            const status = tableStatus.find((s) => s.table === t);
            const exists = status?.exists ?? false;
            return (
              <div key={t} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <span className="text-sm font-mono text-gray-700">{t}</span>
                {checking ? (
                  <Loader2 className="h-4 w-4 animate-spin text-gray-300" />
                ) : exists ? (
                  <span className="flex items-center gap-1 text-green-600 text-xs font-semibold">
                    <CheckCircle className="h-4 w-4" /> Ready
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-red-500 text-xs font-semibold">
                    <XCircle className="h-4 w-4" /> Missing
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {allTablesExist && (
          <div className="mt-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 flex items-center gap-2 text-green-700 text-sm font-medium">
            <CheckCircle className="h-5 w-5" />
            All tables exist - your database is ready!
            <Link href="/dashboard" className="ml-auto btn-primary text-xs flex items-center gap-1">Go to Dashboard <ArrowRight className="h-3 w-3" /></Link>
          </div>
        )}
      </div>

      {/* -- Option 1: Auto migrate -- */}
      {!allTablesExist && (
        <div className="card p-5 space-y-4">
          <div>
            <h2 className="font-semibold text-gray-800 mb-1">Option 1 - Auto Migrate (Recommended)</h2>
            <p className="text-sm text-gray-500">
              Paste your Supabase Management API token and click Run - tables will be created automatically.
            </p>
          </div>

          <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-sm text-blue-800 space-y-1">
            <p className="font-semibold">How to get your token:</p>
            <ol className="list-decimal list-inside space-y-1 text-blue-700">
              <li>Go to <a href="https://supabase.com/dashboard/account/tokens" target="_blank" rel="noreferrer" className="underline font-medium">supabase.com/dashboard/account/tokens</a></li>
              <li>Click <strong>Generate new token</strong></li>
              <li>Copy it and paste below</li>
            </ol>
          </div>

          <div>
            <label className="label">Management API Token</label>
            <input
              type="password"
              className="input font-mono text-sm"
              placeholder="sbp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </div>

          {result && (
            <div className={`rounded-xl border px-4 py-3 flex items-start gap-2 text-sm ${result.success ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
              {result.success ? <CheckCircle className="h-5 w-5 shrink-0 mt-0.5" /> : <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />}
              <span>{result.success ? 'Migration completed successfully! All tables created.' : result.error}</span>
            </div>
          )}

          <button onClick={runMigration} disabled={running || !token.trim()} className="btn-primary w-full justify-center">
            {running ? <><Loader2 className="h-4 w-4 animate-spin" /> Running migration…</> : <><Database className="h-4 w-4" /> Run Migration</>}
          </button>
        </div>
      )}

      {/* -- Option 2: Manual -- */}
      {!allTablesExist && (
        <div className="card p-5 space-y-4">
          <div>
            <h2 className="font-semibold text-gray-800 mb-1">Option 2 - Manual (SQL Editor)</h2>
            <p className="text-sm text-gray-500">Copy the SQL and paste it into the Supabase SQL Editor.</p>
          </div>

          <div className="flex gap-3">
            <button onClick={copySql} className="btn-secondary flex-1 justify-center">
              {copied ? <><Check className="h-4 w-4 text-green-600" /> Copied!</> : <><Copy className="h-4 w-4" /> Copy Migration SQL</>}
            </button>
            <a
              href={SQL_EDITOR_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-primary flex-1 justify-center"
            >
              <ExternalLink className="h-4 w-4" />
              Open SQL Editor
            </a>
          </div>

          <p className="text-xs text-gray-400">
            The SQL file is also saved at <span className="font-mono bg-gray-100 px-1 rounded">supabase/migrations/FULL_MIGRATION.sql</span> in your project folder.
          </p>
        </div>
      )}

      {/* -- Create Users Table -- */}
      {!usersTableExists && (
        <div className="card p-5 space-y-4 border-orange-200 bg-orange-50/30">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-orange-500" />
            <h2 className="font-semibold text-gray-800">Create Users Table</h2>
            <span className="ml-auto text-xs bg-red-100 text-red-600 font-semibold px-2 py-0.5 rounded-full">Required for login</span>
          </div>
          <p className="text-sm text-gray-500">
            The <span className="font-mono bg-gray-100 px-1 rounded">users</span> table is missing. Copy the SQL below and run it in the Supabase SQL Editor - no token needed.
          </p>
          <pre className="text-xs font-mono bg-gray-900 text-green-300 rounded-xl p-4 overflow-x-auto whitespace-pre-wrap">{USERS_SQL}</pre>
          <div className="flex gap-3">
            <button onClick={copyUsersSql} className="btn-secondary flex-1 justify-center">
              {copiedUsers ? <><Check className="h-4 w-4 text-green-600" /> Copied!</> : <><Copy className="h-4 w-4" /> Copy SQL</>}
            </button>
            <a href={SQL_EDITOR_URL} target="_blank" rel="noreferrer" className="btn-primary flex-1 justify-center">
              <ExternalLink className="h-4 w-4" /> Open SQL Editor
            </a>
          </div>
          <p className="text-xs text-gray-400">After running: click <strong>Refresh</strong> above to confirm the table is created.</p>
        </div>
      )}

      {/* -- Seed Users -- */}
      {usersTableExists && (
        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-orange-500" />
            <h2 className="font-semibold text-gray-800">Create Default Accounts</h2>
          </div>
          <p className="text-sm text-gray-500">
            Create the default <strong>admin</strong> (superadmin) and <strong>user</strong> accounts. Safe to run - skips if accounts already exist.
          </p>

          {seedResult?.success && seedResult.accounts && (
            <div className="rounded-xl bg-green-50 border border-green-200 p-4 space-y-2">
              <p className="text-sm font-semibold text-green-700 flex items-center gap-1"><CheckCircle className="h-4 w-4" /> Accounts created!</p>
              {seedResult.accounts.map((a) => (
                <div key={a.username} className="text-xs font-mono bg-white rounded-lg border border-green-200 px-3 py-2 flex gap-4">
                  <span className="text-gray-500">username:</span> <span className="font-semibold text-gray-900">{a.username}</span>
                  <span className="text-gray-500 ml-2">password:</span> <span className="font-semibold text-gray-900">{a.password}</span>
                  <span className="text-gray-500 ml-2">role:</span> <span className={`font-semibold ${a.role === 'admin' ? 'text-orange-600' : 'text-blue-600'}`}>{a.role.replace('_', ' ')}</span>
                </div>
              ))}
              <p className="text-xs text-green-600 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Save these credentials - you can change passwords later.</p>
            </div>
          )}

          {seedResult?.error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {seedResult.error}
            </div>
          )}

          {seedResult?.accounts && seedResult.accounts[0]?.username === 'admin' && !seedResult?.error && (
            <p className="text-xs text-gray-400">Already seeded? This means accounts already exist in the database.</p>
          )}

          <button onClick={seedUsers} disabled={seeding} className="btn-primary w-full justify-center">
            {seeding ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating accounts…</> : <><Users className="h-4 w-4" /> Seed Default Accounts</>}
          </button>
        </div>
      )}
    </div>
  );
}