"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

/**
 * Handles client-side OAuth hash redirects (e.g. /#access_token=... if Implicit flow
 * or Site URL fallback occurs) and ensures signed-in users on /login or /signup
 * move straight to /dashboard.
 */
export function AuthRedirectListener() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const { isConfigured } = getSupabaseConfig();
    if (!isConfigured) return;

    const hash = window.location.hash;
    const hasOAuthHash =
      hash.includes("access_token=") || hash.includes("refresh_token=");

    if (!hasOAuthHash && pathname !== "/login" && pathname !== "/signup") {
      return;
    }

    const supabase = createClient();

    if (hasOAuthHash) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
        }
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        (event === "SIGNED_IN" || event === "INITIAL_SESSION") &&
        session &&
        (hasOAuthHash || pathname === "/login" || pathname === "/signup")
      ) {
        router.replace("/dashboard");
        router.refresh();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  return null;
}
