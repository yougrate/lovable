import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Profile = {
  id: string; username: string; display_name: string | null; avatar_url: string | null; bio: string | null;
  session_count?: number; total_minutes?: number;
};

export default function Discover() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [following, setFollowing] = useState<Set<string>>(new Set());

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("*").neq("id", user.id).limit(50);
    const list = (data ?? []) as Profile[];
    // fetch session counts in parallel
    const enriched = await Promise.all(list.map(async (p) => {
      const { data: s } = await supabase.from("sessions").select("duration_minutes").eq("user_id", p.id);
      return { ...p, session_count: s?.length ?? 0, total_minutes: (s ?? []).reduce((a, b) => a + b.duration_minutes, 0) };
    }));
    setProfiles(enriched);

    const { data: f } = await supabase.from("follows").select("following_id").eq("follower_id", user.id);
    setFollowing(new Set((f ?? []).map(x => x.following_id)));
  };

  useEffect(() => { load(); }, [user]);

  const toggle = async (id: string) => {
    if (!user) return;
    if (following.has(id)) {
      await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", id);
      following.delete(id);
    } else {
      const { error } = await supabase.from("follows").insert({ follower_id: user.id, following_id: id });
      if (error) return toast.error(error.message);
      following.add(id);
    }
    setFollowing(new Set(following));
  };

  return (
    <Layout>
      <div className="container max-w-3xl py-8">
        <h1 className="font-display text-4xl font-bold mb-1">Discover</h1>
        <p className="text-muted-foreground font-mono uppercase text-xs tracking-wider mb-8">find people grinding too.</p>

        <div className="grid sm:grid-cols-2 gap-4">
          {profiles.map(p => {
            const isFollowing = following.has(p.id);
            const initials = (p.display_name || p.username).slice(0, 2).toUpperCase();
            return (
              <div key={p.id} className="brutal-card p-5">
                <div className="flex items-start gap-3 mb-3">
                  <Link to={`/u/${p.username}`}>
                    {p.avatar_url ? (
                      <img src={p.avatar_url} alt={p.username} className="w-12 h-12 border-2 border-foreground object-cover" />
                    ) : (
                      <div className="w-12 h-12 border-2 border-foreground bg-accent flex items-center justify-center font-display font-bold">{initials}</div>
                    )}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/u/${p.username}`} className="font-display font-bold hover:underline underline-offset-4 block truncate">{p.display_name || p.username}</Link>
                    <div className="text-xs font-mono text-muted-foreground">@{p.username}</div>
                  </div>
                </div>
                {p.bio && <p className="text-sm mb-3 line-clamp-2">{p.bio}</p>}
                <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider mb-3">
                  <span>{p.session_count} sessions</span>
                  <span>{Math.round((p.total_minutes ?? 0) / 60)}h logged</span>
                </div>
                <Button onClick={() => toggle(p.id)} variant={isFollowing ? "outline" : "default"} size="sm" className="w-full border-2 border-foreground">
                  {isFollowing ? "Following" : "Follow"}
                </Button>
              </div>
            );
          })}
        </div>
        {profiles.length === 0 && <p className="text-center text-muted-foreground py-12 font-mono">No other users yet — invite a friend!</p>}
      </div>
    </Layout>
  );
}
