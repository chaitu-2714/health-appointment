import { Link, NavLink, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid grid-rows-[auto,1fr,auto] bg-gradient-to-b from-sky-50 to-white dark:from-[#0b1220] dark:to-[#0b1220]">
      <Header />
      <main className="container py-10">{children}</main>
      <Footer />
    </div>
  );
}

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-background/70 border-b">
      <div className="container h-16 flex items-center justify-between">
        <NavLink to="/" className="font-extrabold text-xl tracking-tight">
          <span className="text-primary">Care</span>Link
        </NavLink>
        <nav className="hidden md:flex items-center gap-6 text-sm">
          <NavLink to="/" className={({isActive})=>`hover:text-primary transition ${isActive?"text-primary":"text-muted-foreground"}`}>Home</NavLink>
          {user && <NavLink to="/dashboard" className={({isActive})=>`hover:text-primary transition ${isActive?"text-primary":"text-muted-foreground"}`}>Dashboard</NavLink>}
        </nav>
        <div className="flex items-center gap-3">
          {!user ? (
            <>
              <AuthDialog mode="login" />
              <AuthDialog mode="register" />
            </>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground hidden sm:block">{user.name} · {user.role}</span>
              <Button variant="outline" onClick={()=>navigate("/dashboard")}>Dashboard</Button>
              <Button variant="default" onClick={logout}>Logout</Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t">
      <div className="container py-8 text-sm text-muted-foreground flex flex-col sm:flex-row items-center justify-between gap-2">
        <p>© {new Date().getFullYear()} CareLink Health</p>
        <p>Secure, simple healthcare booking.</p>
      </div>
    </footer>
  );
}

function AuthDialog({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"patient" | "doctor">("patient");
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setLoading(true);
    try {
      if (mode === "login") await login(email, password);
      else await register({ name, email, password, role });
      setOpen(false);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {mode === "login" ? (
          <Button variant="ghost">Log in</Button>
        ) : (
          <Button>Sign up</Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "login" ? "Welcome back" : "Create your account"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          {mode === "register" && (
            <div className="grid gap-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" value={name} onChange={(e)=>setName(e.target.value)} placeholder="John Doe" />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          {mode === "register" && (
            <div className="grid gap-2">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v)=>setRole(v as any)}>
                <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="patient">Patient</SelectItem>
                  <SelectItem value="doctor">Doctor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <Button onClick={handle} disabled={loading}>{loading?"Please wait...":(mode === "login"?"Log in":"Create account")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
