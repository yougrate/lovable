import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { SessionCard, SessionRow } from "@/components/SessionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatDuration } from "@/lib/categories";
import { toast } from "sonner";

type Profile = { id: string; username: string; display_name: string | null; avatar_url: string | null; bio: string | null };

export default function Profile() {
  const { username } = useParams<{ username?: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [edit, setEdit] = useState({ display_name: "", bio: "", avatar_url: "" });

  const isMe = !username || (profile && user?.id === profile.id);

  const load = async () => {
    let query = supabase.from("profiles").select("*");
    query = username ? query.eq("username", username) : query.eq("id", user!.id);
    const { data: p } = await query.maybeSingle();
    if (!p) return;
    setProfile(p);
    setEdit({ display_name: p.display_name ?? "", bio: p.bio ?? "", avatar_url: p.avatar_url ?? "" });

    const { data: s } = await supabase.from("sessions")
      .select("*, profiles!sessions_user_id_fkey(username, display_name, avatar_url), likes(user_id)")
      .eq("user_id", p.id).order("created_at", { ascending: false });
    setSessions((s as any) ?? []);

    const [{ count: fc }, { count: gc }] = await Promise.all([
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", p.id),
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", p.id),
    ]);
    setFollowerCount(fc ?? 0);
    setFollowingCount(gc ?? 0);

    if (user && user.id !== p.id) {
      const { data: f } = await supabase.from("follows").select("*").eq("follower_id", user.id).eq("following_id", p.id).maybeSingle();
      setIsFollowing(!!f);
    }
  };

  useEffect(() => { if (user) load(); }, [username, user]);

  const toggleFollow = async () => {
    if (!user || !profile) return;
    if (isFollowing) {
      await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", profile.id);
      setFollowerCount(c => c - 1);
    } else {
      const { error } = await supabase.from("follows").insert({ follower_id: user.id, following_id: profile.id });
      if (error) return toast.error(error.message);
      setFollowerCount(c => c + 1);
    }
    setIsFollowing(!isFollowing);
  };

  const saveProfile = async () => {
    if (!profile) return;
    const { error } = await supabase.from("profiles").update({
      display_name: edit.display_name.trim() || null,
      bio: edit.bio.trim() || null,
      avatar_url: edit.avatar_url.trim() || null,
    }).eq("id", profile.id);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    setEditOpen(false);
    load();
  };

  if (!profile) return <Layout><div className="container py-12 font-mono text-muted-foreground">Loading...</div></Layout>;

  const totalMin = sessions.reduce((a, s) => a + s.duration_minutes, 0);
  const initials = (profile.display_name || profile.username).slice(0, 2).toUpperCase();

  return (
    <Layout>
      <div className="container max-w-2xl py-8">
        <div className="brutal-card p-6 mb-8">
          <div className="flex items-start gap-4 mb-4">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.username} className="w-20 h-20 border-2 border-foreground object-cover" />
            ) : (
              <div className="w-20 h-20 border-2 border-foreground bg-accent flex items-center justify-center font-display font-bold text-2xl">{initials}</div>
            )}
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-3xl font-bold leading-tight">{profile.display_name || profile.username}</h1>
              <div className="text-sm font-mono text-muted-foreground">@{profile.username}</div>
            </div>
            {isMe ? (
              <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogTrigger asChild><Button variant="outline" className="border-2 border-foreground">Edit</Button></DialogTrigger>
                <DialogContent className="border-2 border-foreground">
                  <DialogHeader><DialogTitle className="font-display">Edit profile</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div><Label>Display name</Label><Input value={edit.display_name} onChange={e => setEdit({...edit, display_name: e.target.value})} className="border-2 border-foreground" /></div>
                    <div><Label>Bio</Label><Textarea rows={3} value={edit.bio} onChange={e => setEdit({...edit, bio: e.target.value})} className="border-2 border-foreground" /></div>
                    <div><Label>Avatar URL</Label><Input value={edit.avatar_url} onChange={e => setEdit({...edit, avatar_url: e.target.value})} className="border-2 border-foreground" /></div>
                    <Button onClick={saveProfile} className="w-full">Save</Button>
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <Button onClick={toggleFollow} variant={isFollowing ? "outline" : "default"} className="border-2 border-foreground">
                {isFollowing ? "Following" : "Follow"}
              </Button>
            )}
          </div>

          {profile.bio && <p className="mb-4">{profile.bio}</p>}

          <div className="grid grid-cols-3 gap-3 pt-4 border-t-2 border-foreground">
            <Stat label="Sessions" value={sessions.length} />
            <Stat label="Hours" value={Math.round(totalMin / 60)} />
            <Stat label="Followers" value={followerCount} />
          </div>
        </div>

        <h2 className="font-display text-2xl font-bold mb-4">Activity</h2>
        {sessions.length === 0 ? (
          <div className="text-center py-12 font-mono text-muted-foreground">No sessions yet.</div>
        ) : (
          <div className="space-y-5">{sessions.map(s => <SessionCard key={s.id} session={s} onChange={load} />)}</div>
        )}
      </div>
    </Layout>
  );
}

const Stat = ({ label, value }: { label: string; value: number }) => (
  <div>
    <div className="font-display text-2xl font-bold">{value}</div>
    <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">{label}</div>
  </div>
);
