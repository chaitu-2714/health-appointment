import Layout from "@/components/Layout";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { AppointmentItem, MyAppointmentsResponse } from "@shared/api";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { token, user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["appointments"],
    queryFn: async (): Promise<MyAppointmentsResponse> => {
      const res = await fetch("/api/appointments", { headers: { Authorization: `Bearer ${token}` } });
      return res.json();
    },
    enabled: !!token,
  });

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/appointments/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
  });

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/appointments/${id}/approve`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
  });

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Welcome, {user?.name}. Manage your appointments below.</p>
      </div>
      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <div className="overflow-x-auto border rounded-lg">
          <table className="min-w-full text-sm">
            <thead className="bg-muted/40">
              <tr>
                <th className="text-left p-3">When</th>
                <th className="text-left p-3">With</th>
                <th className="text-left p-3">Status</th>
                <th className="text-right p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.appointments || []).map((a: AppointmentItem) => (
                <tr key={a.id} className="border-t">
                  <td className="p-3">{new Date(a.time).toLocaleString()}</td>
                  <td className="p-3">{user?.role === 'doctor' ? a.patientName : a.doctorName}</td>
                  <td className="p-3 capitalize">{a.status}</td>
                  <td className="p-3 text-right">
                    {user?.role === 'doctor' && a.status === 'pending' && (
                      <Button size="sm" className="mr-2" onClick={()=>approve.mutate(a.id)}>Approve</Button>
                    )}
                    <Button size="sm" variant="outline" onClick={()=>cancel.mutate(a.id)}>Cancel</Button>
                  </td>
                </tr>
              ))}
              {(data?.appointments || []).length === 0 && (
                <tr><td className="p-3 text-muted-foreground" colSpan={4}>No appointments yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
