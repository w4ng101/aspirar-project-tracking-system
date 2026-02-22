import { redirect } from 'next/navigation';
import SetupBanner from '@/components/SetupBanner';
import ProjectsClient from '@/components/projects/ProjectsClient';
import { getSession } from '@/lib/session';

function isSupabaseConfigured() {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

export default async function ProjectsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
        <SetupBanner />
      </div>
    );
  }

  const session = await getSession();
  return <ProjectsClient role={session?.role ?? 'user'} />;
}
