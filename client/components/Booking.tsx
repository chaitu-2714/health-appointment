import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { DoctorCard as DocCard, DoctorDetail } from "@shared/api";
import { useAuth } from "@/hooks/useAuth";

export function DoctorCard({ doctor }: { doctor: DocCard }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className="hover:shadow-md transition">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{doctor.name}</span>
          <span className="text-xs text-muted-foreground">{doctor.location}</span>
        </CardTitle>
        <CardDescription>{doctor.specialization}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground line-clamp-2">{doctor.bio}</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>Book</Button>
          </DialogTrigger>
          <BookingDialog doctorId={doctor.id} onBooked={()=>setOpen(false)} />
        </Dialog>
      </CardContent>
    </Card>
  );
}

export function BookingDialog({ doctorId, onBooked }: { doctorId: string; onBooked: ()=>void }) {
  const { token, user } = useAuth();
  const [detail, setDetail] = useState<DoctorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let closed = false;
    const load = async () => {
      const res = await fetch(`/api/doctors/${doctorId}`);
      const data: DoctorDetail = await res.json();
      if (!closed) { setDetail(data); setLoading(false); }
    };
    load();

    const ev = new EventSource(`/api/availability/stream?doctorId=${doctorId}`);
    ev.onmessage = (m) => {
      try {
        const data = JSON.parse(m.data) as { slots: string[] };
        setDetail((d)=> d ? { ...d, slots: data.slots } : d);
      } catch {}
    };
    return () => { closed = true; ev.close(); };
  }, [doctorId]);

  const sortedSlots = useMemo(() => (detail?.slots || []).slice(0, 30), [detail]);

  const book = async () => {
    if (!token || !user) { alert("Please log in first"); return; }
    if (!selected) return;
    const res = await fetch("/api/appointments", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ doctorId, time: selected }) });
    if (!res.ok) { const e = await res.json().catch(()=>({error:"Failed"})); alert(e.error || "Booking failed"); return; }
    onBooked();
    alert("Appointment requested");
  };

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Book appointment</DialogTitle>
      </DialogHeader>
      {loading || !detail ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <div className="grid gap-4">
          <div>
            <p className="font-medium">{detail.name}</p>
            <p className="text-sm text-muted-foreground">{detail.specialization} · {detail.location}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-80 overflow-auto pr-1">
            {sortedSlots.map((s) => (
              <button key={s} onClick={()=>setSelected(s)} className={`text-sm rounded-md border p-2 text-left hover:bg-accent ${selected===s?"border-primary ring-2 ring-primary/30":""}`}>
                {new Date(s).toLocaleString()}
              </button>
            ))}
            {sortedSlots.length === 0 && <p className="text-sm text-muted-foreground">No slots available</p>}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline">Close</Button>
            <Button onClick={book} disabled={!selected}>Confirm</Button>
          </div>
        </div>
      )}
    </DialogContent>
  );
}
