import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import PurchasingPage from '@/components/purchasing/PurchasingPage';

export const metadata = { title: 'Purchasing' };

export default async function PurchasingTabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <div className="space-y-6">
      <div className="mb-2">
        <a href={`/projects/${id}`} className="text-blue-600 hover:underline text-sm">← Back to Project Overview</a>
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-900">Purchasing</h2>
        <p className="text-sm text-gray-500 mt-1">Manage purchase requests, orders, deliveries, and supplier payables.</p>
      </div>

      <PurchasingPage projectId={id} />
    </div>
  );
}
