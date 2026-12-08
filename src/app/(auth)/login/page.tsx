"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { ApplyFlowLogo } from "@/components/layout/logo";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const authError = searchParams.get("error");
  const { isConfigured } = getSupabaseConfig();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isConfigured) {
      toast.error("Supabase is not configured. Check .env.local first.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Welcome back to ApplyFlow");
      router.push(
        nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/dashboard"
      );
      router.refresh();
    } catch {
      toast.error("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F7] flex flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6 animate-fade-up">
        <div className="flex justify-center">
          <ApplyFlowLogo />
        </div>

        <Card className="shadow-[0_12px_36px_-16px_rgba(24,24,27,0.08)]">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-xl">Sign in to your workspace</CardTitle>
            <CardDescription>
              Pick up right where you left off in your job search.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {authError === "auth_callback_failed" ? (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900">
                Sign-in could not be completed. Make sure{" "}
                <code className="font-mono">http://localhost:3000/auth/callback</code>{" "}
                is listed under Supabase Redirect URLs and try again.
              </div>
            ) : null}

            {!isConfigured ? (
              <div className="mb-4 rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-xs text-orange-900">
                Supabase environment variables are missing. Add{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
                <code className="font-mono">.env.local</code>.
              </div>
            ) : null}

            <GoogleAuthButton nextPath={nextPath} />

            <div className="relative my-4 flex items-center">
              <div className="flex-1 border-t border-stone-200" />
              <span className="px-3 text-[11px] uppercase tracking-wider text-zinc-400">
                or with email
              </span>
              <div className="flex-1 border-t border-stone-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-full mt-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-zinc-500">
              New to ApplyFlow?{" "}
              <Link
                href="/signup"
                className="font-medium text-orange-600 hover:text-orange-700"
              >
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center text-sm text-zinc-500">
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
