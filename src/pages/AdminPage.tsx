import { AdminDashboard } from '@/components/admin/AdminDashboard'

/** Page Administration : gestion utilisateurs, publications, messages, commentaires. */
export function AdminPage({ token }: { token: string | null }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AdminDashboard token={token} />
    </div>
  )
}
