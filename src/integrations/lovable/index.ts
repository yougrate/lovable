import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL || "https://aidqlukojhnypuvovxcu.supabase.co";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

type SignInOptions = {
  redirect_uri?: string;
  extraParams?: Record<string, string>;
};

export const lovable = {
  auth: {
    signInWithOAuth: async (
      provider: "google" | "apple" | "microsoft" | "lovable",
      opts?: SignInOptions
    ) => {
      // Map "lovable" and "microsoft" to supported Supabase providers
      const supabaseProvider =
        provider === "lovable"
          ? "google"
          : provider === "microsoft"
          ? "azure"
          : provider;

      try {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: supabaseProvider as "google" | "apple" | "azure",
          options: {
            redirectTo: opts?.redirect_uri,
            queryParams: {
              ...opts?.extraParams,
            },
          },
        });

        if (error) {
          return { error };
        }

        if (data?.url) {
          return { redirected: true, url: data.url, data };
        }

        return { data };
      } catch (e) {
        return { error: e instanceof Error ? e : new Error(String(e)) };
      }
    },
  },
};