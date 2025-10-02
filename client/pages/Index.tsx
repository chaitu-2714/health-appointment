import Layout from "@/components/Layout";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import type { DoctorCard as Doc } from "@shared/api";
import { DoctorCard } from "@/components/Booking";
import { useState } from "react";

export default function Index() {
  const [q, setQ] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [location, setLocation] = useState("");
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["doctors", q, specialization, location],
    queryFn: async (): Promise<{ doctors: Doc[] }> => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (specialization) params.set("specialization", specialization);
      if (location) params.set("location", location);
      const res = await fetch(`/api/doctors?${params.toString()}`);
      return res.json();
    },
  });

  return (
    <Layout>
      <section className="py-8 md:py-14">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
                Book appointments with top doctors, instantly
              </h1>
              <p className="mt-4 text-muted-foreground max-w-prose">
                Real-time availability, secure scheduling, and a seamless experience for patients and doctors.
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input placeholder="Search name or specialty" value={q} onChange={(e)=>setQ(e.target.value)} />
                <Select value={specialization} onValueChange={setSpecialization}>
                  <SelectTrigger><SelectValue placeholder="Specialization" /></SelectTrigger>
                  <SelectContent>
                    {['Cardiology','Dermatology','Neurology','Pediatrics','General Medicine'].map(s=> (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input placeholder="Location (e.g., New York)" value={location} onChange={(e)=>setLocation(e.target.value)} />
              </div>
              <div className="mt-3 flex justify-end">
                <Button onClick={()=>refetch()}>Search</Button>
              </div>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-muted-foreground">
              <li>• Real-time slots</li>
              <li>• Email/SMS-ready</li>
              <li>• Doctor approvals</li>
              <li>• Admin controls</li>
            </ul>
          </div>
          <div className="relative">
            <div className="absolute -inset-6 bg-primary/10 blur-3xl rounded-full" />
            <img src="/placeholder.svg" alt="Healthcare" className="relative rounded-2xl border shadow-lg" />
          </div>
        </div>
      </section>

      <section className="py-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Available Doctors</h2>
          {isLoading && <span className="text-sm text-muted-foreground">Loading...</span>}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data?.doctors || []).map((d) => (
            <DoctorCard key={d.id} doctor={d} />
          ))}
        </div>
        {!isLoading && (data?.doctors || []).length === 0 && (
          <p className="text-muted-foreground">No doctors found. Try adjusting filters.</p>
        )}
      </section>
    </Layout>
  );
}
