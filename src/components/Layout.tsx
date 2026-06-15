import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Activity, Compass, Plus, User as UserIcon, LogOut } from "lucide-react";
import { ReactNode } from "react";

const navItem = "flex items-center gap-2 px-3 py-2 text-sm font-medium font-mono uppercase tracking-wider transition-colors";

export const Layout = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const nav = useNavigate();

  const signOut = async () => {
    await supabase.auth.signOut();
    nav("/auth");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b-2 border-foreground bg-background sticky top-0 z-40">
        <div className="container flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 font-display font-bold text-xl">
            <div className="w-8 h-8 bg-accent border-2 border-foreground flex items-center justify-center">
              <Activity className="w-4 h-4" strokeWidth={3} />
            </div>
            DEEPLOG
          </Link>
          {user && (
            <nav className="flex items-center gap-1">
              <NavLink to="/" end className={({ isActive }) => `${navItem} ${isActive ? "bg-accent text-accent-foreground" : "hover:bg-secondary"}`}>
                <Activity className="w-4 h-4" /> <span className="hidden sm:inline">Feed</span>
              </NavLink>
              <NavLink to="/discover" className={({ isActive }) => `${navItem} ${isActive ? "bg-accent text-accent-foreground" : "hover:bg-secondary"}`}>
                <Compass className="w-4 h-4" /> <span className="hidden sm:inline">Discover</span>
              </NavLink>
              <NavLink to="/me" className={({ isActive }) => `${navItem} ${isActive ? "bg-accent text-accent-foreground" : "hover:bg-secondary"}`}>
                <UserIcon className="w-4 h-4" /> <span className="hidden sm:inline">Me</span>
              </NavLink>
              <Link to="/log">
                <Button variant="default" size="sm" className="ml-2 gap-1">
                  <Plus className="w-4 h-4" /> Log
                </Button>
              </Link>
              <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
                <LogOut className="w-4 h-4" />
              </Button>
            </nav>
          )}
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t-2 border-foreground py-6 mt-12">
        <div className="container text-xs font-mono text-muted-foreground uppercase tracking-wider">
          DEEPLOG / TRACK THE WORK / © 2026
        </div>
      </footer>
    </div>
  );
};
