import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import heroImg from "@/assets/hero-shape.jpg";

export default function Auth() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && user) nav("/", { replace: true }); }, [user, loading, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { username: username.trim().toLowerCase(), display_name: username.trim() },
        },
      });
      if (error) toast.error(error.message); else toast.success("Account created. Check your email to verify.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error(error.message);
    }
    setBusy(false);
  };

  const google = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) toast.error("Google sign-in failed");
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-foreground text-background relative overflow-hidden">
        <Link to="/auth" className="font-display font-bold text-2xl relative z-10">DEEPLOG</Link>
        <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-90" width={1280} height={1280} />
        <div className="relative z-10 max-w-md">
          <h1 className="font-display font-bold text-5xl leading-[0.95] mb-4">
            Track the work.<br/>Share the grind.
          </h1>
          <p className="text-background/70 font-mono text-sm uppercase tracking-wider">
            Strava-style logs for your craft, code, study & hustle.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 font-display font-bold text-2xl">DEEPLOG</div>
          <h2 className="font-display text-4xl font-bold mb-2">{mode === "signin" ? "Welcome back" : "Start logging"}</h2>
          <p className="text-muted-foreground mb-8">{mode === "signin" ? "Sign in to your deep work feed." : "Create your account in seconds."}</p>

          <Button onClick={google} variant="outline" className="w-full mb-4 border-2 border-foreground shadow-brutal-sm hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all">
            Continue with Google
          </Button>

          <div className="flex items-center gap-3 my-6 text-xs font-mono uppercase text-muted-foreground">
            <div className="flex-1 h-px bg-border" /> or <div className="flex-1 h-px bg-border" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <Label htmlFor="username">Username</Label>
                <Input id="username" required minLength={2} maxLength={24} pattern="[a-zA-Z0-9_]+" value={username} onChange={e => setUsername(e.target.value)} className="border-2 border-foreground" />
              </div>
            )}
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={e => setEmail(e.target.value)} className="border-2 border-foreground" />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} className="border-2 border-foreground" />
            </div>
            <Button type="submit" disabled={busy} className="w-full shadow-brutal hover:shadow-none hover:translate-x-1 hover:translate-y-1 transition-all">
              {busy ? "..." : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <button onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="mt-6 text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">
            {mode === "signin" ? "No account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}