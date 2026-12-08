import { DashboardShell } from '@/components/DashboardShell';
import { MasakiniProvider } from '@/components/providers/MasakiniProvider';
import { getDashboardData, requireProfile } from '@/lib/data/queries';

// Data selalu segar dari Supabase per request
export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const data = await getDashboardData(profile);

  return (
    <MasakiniProvider
      currentUser={profile}
      initialUsers={data.users}
      initialMenus={data.menus}
      initialOrders={data.orders}
      initialExpenses={data.expenses}
    >
      <DashboardShell>{children}</DashboardShell>
    </MasakiniProvider>
  );
}
