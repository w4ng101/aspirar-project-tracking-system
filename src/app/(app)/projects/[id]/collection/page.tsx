import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import CollectionPage from '@/components/collection/CollectionPage';

export const metadata = { title: 'Collection' };

export default async function CollectionTabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <div className="space-y-6">
      <div className="mb-2">
        <a href={`/projects/${id}`} className="text-blue-600 hover:underline text-sm">← Back to Project Overview</a>
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-900">Collection</h2>
        <p className="text-sm text-gray-500 mt-1">Manage contract billings, invoices, payment collections, and AR aging.</p>
      </div>

      <CollectionPage projectId={id} />
    </div>
  );
}
