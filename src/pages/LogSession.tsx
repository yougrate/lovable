import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES } from "@/lib/categories";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { ImageIcon, X } from "lucide-react";

export default function LogSession() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("side-project");
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("30");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFile = (f: File | null) => {
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const total = (parseInt(hours || "0") || 0) * 60 + (parseInt(minutes || "0") || 0);
    if (total <= 0) return toast.error("Duration must be at least 1 minute");
    setBusy(true);

    let image_url: string | null = null;
    if (file) {
      const ext = file.name.split(".").pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("session-images").upload(path, file);
      if (upErr) { toast.error(upErr.message); setBusy(false); return; }
      const { data } = supabase.storage.from("session-images").getPublicUrl(path);
      image_url = data.publicUrl;
    }

    const { error } = await supabase.from("sessions").insert({
      user_id: user.id, title: title.trim(), category, duration_minutes: total,
      notes: notes.trim() || null, image_url,
    });
    if (error) { toast.error(error.message); setBusy(false); return; }
    toast.success("Session logged");
    nav("/");
  };

  return (
    <Layout>
      <div className="container max-w-2xl py-8">
        <h1 className="font-display text-4xl font-bold mb-1">Log a session</h1>
        <p className="text-muted-foreground font-mono uppercase text-xs tracking-wider mb-8">capture the focus.</p>

        <form onSubmit={submit} className="brutal-card p-6 space-y-5">
          <div>
            <Label htmlFor="title">What did you work on?</Label>
            <Input id="title" required maxLength={120} placeholder="Built the auth flow" value={title} onChange={e => setTitle(e.target.value)} className="border-2 border-foreground" />
          </div>

          <div>
            <Label>Category</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
              {CATEGORIES.map(c => (
                <button type="button" key={c.value} onClick={() => setCategory(c.value)}
                  className={`p-3 border-2 border-foreground text-sm font-mono uppercase tracking-tight text-left ${category === c.value ? "bg-accent shadow-brutal-sm" : "bg-background hover:bg-secondary"}`}>
                  <div className="text-lg mb-0.5">{c.emoji}</div>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="hours">Hours</Label>
              <Input id="hours" type="number" min="0" max="24" value={hours} onChange={e => setHours(e.target.value)} className="border-2 border-foreground" />
            </div>
            <div>
              <Label htmlFor="min">Minutes</Label>
              <Input id="min" type="number" min="0" max="59" value={minutes} onChange={e => setMinutes(e.target.value)} className="border-2 border-foreground" />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" rows={4} maxLength={1000} placeholder="What did you learn? What's next?" value={notes} onChange={e => setNotes(e.target.value)} className="border-2 border-foreground resize-none" />
          </div>

          <div>
            <Label>Photo (optional)</Label>
            {preview ? (
              <div className="relative mt-2 border-2 border-foreground">
                <img src={preview} alt="" className="w-full max-h-80 object-cover" />
                <button type="button" onClick={() => onFile(null)} className="absolute top-2 right-2 w-8 h-8 bg-background border-2 border-foreground flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="mt-2 flex flex-col items-center justify-center gap-2 p-8 border-2 border-dashed border-foreground cursor-pointer hover:bg-secondary">
                <ImageIcon className="w-6 h-6" />
                <span className="font-mono text-sm uppercase">Add photo</span>
                <input type="file" accept="image/*" className="sr-only" onChange={e => onFile(e.target.files?.[0] ?? null)} />
              </label>
            )}
          </div>

          <Button type="submit" disabled={busy} className="w-full shadow-brutal hover:shadow-none hover:translate-x-1 hover:translate-y-1 transition-all">
            {busy ? "Logging..." : "Log session"}
          </Button>
        </form>
      </div>
    </Layout>
  );
}
