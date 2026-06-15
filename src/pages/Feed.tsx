import { useEffect, useState } from "react";
import { Layout } from "@/components/Layout";
import { SessionCard, SessionRow } from "@/components/SessionCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, Sparkles } from "lucide-react";

export default function Feed() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [tab, setTab] = useState<"following" | "global">("following");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    let query = supabase
      .from("sessions")
      .select("*, profiles!sessions_user_id_fkey(username, display_name, avatar_url), likes(user_id)")
      .order("created_at", { ascending: false })
      .limit(50);

    if (tab === "following") {
      const { data: follows } = await supabase.from("follows").select("following_id").eq("follower_id", user.id);
      const ids = [user.id, ...(follows ?? []).map(f => f.following_id)];
      query = query.in("user_id", ids);
    }

    const { data } = await query;
    setSessions((data as any) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user, tab]);

  return (
    <Layout>
      <div className="container max-w-2xl py-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h1 className="font-display text-4xl font-bold">Feed</h1>
            <p className="text-muted-foreground text-sm font-mono uppercase tracking-wider">deep work, logged.</p>
          </div>
          <Link to="/log"><Button className="gap-1 shadow-brutal-sm hover:shadow-none transition-all"><Plus className="w-4 h-4" /> Log</Button></Link>
        </div>

        <div className="flex gap-2 mb-6 border-b-2 border-foreground">
          {(["following", "global"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 font-mono uppercase text-sm tracking-wider border-2 border-b-0 -mb-0.5 ${tab === t ? "bg-accent border-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              {t}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-12 font-mono text-muted-foreground">loading...</div>
        ) : sessions.length === 0 ? (
          <div className="brutal-card p-10 text-center">
            <Sparkles className="w-10 h-10 mx-auto mb-4 text-accent" />
            <h3 className="font-display text-2xl font-bold mb-2">
              {tab === "following" ? "Your feed is quiet" : "No sessions yet"}
            </h3>
            <p className="text-muted-foreground mb-6">
              {tab === "following" ? "Follow people on Discover, or log your first session." : "Be the first to log."}
            </p>
            <div className="flex gap-2 justify-center">
              <Link to="/discover"><Button variant="outline" className="border-2 border-foreground">Discover</Button></Link>
              <Link to="/log"><Button>Log a session</Button></Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {sessions.map(s => <SessionCard key={s.id} session={s} onChange={load} />)}
          </div>
        )}
      </div>
    </Layout>
  );
}
