import { Link } from "react-router-dom";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { CATEGORIES, categoryEmoji, categoryLabel, formatDuration } from "@/lib/categories";
import { Heart, Clock, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export type SessionRow = {
  id: string;
  user_id: string;
  title: string;
  category: string;
  duration_minutes: number;
  notes: string | null;
  image_url: string | null;
  created_at: string;
  profiles: { username: string; display_name: string | null; avatar_url: string | null } | null;
  likes: { user_id: string }[];
};

export const SessionCard = ({ session, onChange }: { session: SessionRow; onChange?: () => void }) => {
  const { user } = useAuth();
  const [liking, setLiking] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const liked = !!session.likes.find(l => l.user_id === user?.id);
  const likeCount = session.likes.length;
  const isOwner = user?.id === session.user_id;

  const [edit, setEdit] = useState({
    title: session.title,
    category: session.category,
    hours: String(Math.floor(session.duration_minutes / 60)),
    minutes: String(session.duration_minutes % 60),
    notes: session.notes ?? "",
  });

  const toggleLike = async () => {
    if (!user || liking) return;
    setLiking(true);
    if (liked) {
      const { error } = await supabase.from("likes").delete().eq("user_id", user.id).eq("session_id", session.id);
      if (error) toast.error(error.message);
    } else {
      const { error } = await supabase.from("likes").insert({ user_id: user.id, session_id: session.id });
      if (error) toast.error(error.message);
    }
    setLiking(false);
    onChange?.();
  };

  const saveEdit = async () => {
    const total = (parseInt(edit.hours || "0") || 0) * 60 + (parseInt(edit.minutes || "0") || 0);
    if (!edit.title.trim()) return toast.error("Title required");
    if (total <= 0) return toast.error("Duration must be at least 1 minute");
    setBusy(true);
    const { error } = await supabase.from("sessions").update({
      title: edit.title.trim(),
      category: edit.category,
      duration_minutes: total,
      notes: edit.notes.trim() || null,
    }).eq("id", session.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Session updated");
    setEditOpen(false);
    onChange?.();
  };

  const doDelete = async () => {
    setBusy(true);
    // best-effort image cleanup
    if (session.image_url) {
      const marker = "/session-images/";
      const idx = session.image_url.indexOf(marker);
      if (idx >= 0) {
        const path = session.image_url.slice(idx + marker.length);
        await supabase.storage.from("session-images").remove([path]);
      }
    }
    const { error } = await supabase.from("sessions").delete().eq("id", session.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Session deleted");
    setDeleteOpen(false);
    onChange?.();
  };

  const p = session.profiles;
  const initials = (p?.display_name || p?.username || "?").slice(0, 2).toUpperCase();

  return (
    <article className="brutal-card p-5 animate-fade-up">
      <header className="flex items-start gap-3 mb-4">
        <Link to={`/u/${p?.username}`} className="shrink-0">
          {p?.avatar_url ? (
            <img src={p.avatar_url} alt={p.username} className="w-10 h-10 border-2 border-foreground object-cover" />
          ) : (
            <div className="w-10 h-10 border-2 border-foreground bg-accent flex items-center justify-center font-display font-bold text-sm">
              {initials}
            </div>
          )}
        </Link>
        <div className="flex-1 min-w-0">
          <Link to={`/u/${p?.username}`} className="font-display font-semibold hover:underline underline-offset-4">
            {p?.display_name || p?.username}
          </Link>
          <div className="text-xs text-muted-foreground font-mono">
            @{p?.username} · {formatDistanceToNow(new Date(session.created_at), { addSuffix: true })}
          </div>
        </div>
        <span className="accent-chip">{categoryEmoji(session.category)} {categoryLabel(session.category)}</span>
        {isOwner && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button aria-label="Session actions" className="p-1.5 border-2 border-foreground hover:bg-secondary">
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="border-2 border-foreground">
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil className="w-4 h-4 mr-2" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-destructive focus:text-destructive">
                <Trash2 className="w-4 h-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>

      <h3 className="font-display text-2xl font-bold mb-2 leading-tight">{session.title}</h3>

      <div className="flex items-center gap-4 mb-3 text-sm font-mono">
        <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {formatDuration(session.duration_minutes)}</span>
      </div>

      {session.notes && <p className="text-foreground/80 mb-4 whitespace-pre-wrap">{session.notes}</p>}

      {session.image_url && (
        <div className="mb-4 -mx-5 border-y-2 border-foreground">
          <img src={session.image_url} alt="" className="w-full max-h-[500px] object-cover" loading="lazy" />
        </div>
      )}

      <footer className="flex items-center gap-1 pt-3 border-t border-border">
        <button
          onClick={toggleLike}
          disabled={liking}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-mono border-2 border-foreground transition-all hover:shadow-brutal-sm hover:-translate-x-0.5 hover:-translate-y-0.5 ${liked ? "bg-accent text-accent-foreground" : "bg-background"}`}
        >
          <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} /> {likeCount}
        </button>
      </footer>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="border-2 border-foreground">
          <DialogHeader><DialogTitle className="font-display">Edit session</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input value={edit.title} onChange={e => setEdit({ ...edit, title: e.target.value })} className="border-2 border-foreground" />
            </div>
            <div>
              <Label>Category</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {CATEGORIES.map(c => (
                  <button type="button" key={c.value} onClick={() => setEdit({ ...edit, category: c.value })}
                    className={`p-2 border-2 border-foreground text-xs font-mono uppercase text-left ${edit.category === c.value ? "bg-accent shadow-brutal-sm" : "bg-background hover:bg-secondary"}`}>
                    <span className="mr-1">{c.emoji}</span>{c.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Hours</Label>
                <Input type="number" min="0" max="24" value={edit.hours} onChange={e => setEdit({ ...edit, hours: e.target.value })} className="border-2 border-foreground" />
              </div>
              <div>
                <Label>Minutes</Label>
                <Input type="number" min="0" max="59" value={edit.minutes} onChange={e => setEdit({ ...edit, minutes: e.target.value })} className="border-2 border-foreground" />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea rows={4} value={edit.notes} onChange={e => setEdit({ ...edit, notes: e.target.value })} className="border-2 border-foreground resize-none" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} className="border-2 border-foreground">Cancel</Button>
            <Button onClick={saveEdit} disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="border-2 border-foreground">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Delete this session?</AlertDialogTitle>
            <AlertDialogDescription>This can't be undone. Likes and the photo will also be removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-2 border-foreground">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} disabled={busy} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {busy ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
};
