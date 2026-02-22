import Link from 'next/link';
import { ExternalLink, Terminal } from 'lucide-react';

export default function SetupBanner() {
  return (
    <div className="rounded-xl border-2 border-dashed border-yellow-300 bg-yellow-50 p-8 text-center space-y-4">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-yellow-100">
        <Terminal className="h-6 w-6 text-yellow-600" />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-yellow-900">Supabase not configured</h2>
        <p className="text-sm text-yellow-700 mt-1">
          Create a <code className="font-mono bg-yellow-100 px-1 rounded">.env.local</code> file
          with your Supabase credentials to get started.
        </p>
      </div>

      <div className="text-left inline-block bg-gray-900 text-green-400 font-mono text-xs rounded-lg px-5 py-4 space-y-1 w-full max-w-lg">
        <p className="text-gray-400"># .env.local</p>
        <p>NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co</p>
        <p>NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key</p>
        <p>SUPABASE_SERVICE_ROLE_KEY=your-service-role-key</p>
      </div>

      <div className="flex flex-wrap gap-3 justify-center text-sm">
        <a
          href="https://supabase.com/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
        >
          Open Supabase Dashboard
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <span className="text-gray-400 text-xs self-center">
          After adding the file, restart the dev server.
        </span>
      </div>

      <p className="text-xs text-yellow-600">
        Also run <code className="font-mono bg-yellow-100 px-1 rounded">supabase/migrations/001_initial.sql</code> in your Supabase SQL editor.
      </p>
    </div>
  );
}
