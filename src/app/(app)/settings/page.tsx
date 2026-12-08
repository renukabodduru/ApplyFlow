"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  ShieldAlert,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ExtensionManualCard } from "@/components/extension/extension-manual-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";
import {
  EXPERIENCE_LEVELS,
  type ExperienceLevel,
  type IntegrationToken,
  type Profile,
} from "@/types/database";

function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [targetRole, setTargetRole] = useState(profile.target_role ?? "");
  const [experienceLevel, setExperienceLevel] = useState<string>(
    profile.experience_level ?? ""
  );

  const updateProfileMutation = useMutation({
    mutationFn: async (payload: {
      full_name: string;
      target_role: string;
      experience_level: ExperienceLevel | "";
    }) => {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update profile");
      return json;
    },
    onSuccess: () => {
      toast.success("Profile updated");
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      router.refresh();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    updateProfileMutation.mutate({
      full_name: fullName,
      target_role: targetRole,
      experience_level: (experienceLevel as ExperienceLevel) || "",
    });
  }

  return (
    <form onSubmit={handleProfileSubmit} className="space-y-4 max-w-xl">
      <div className="space-y-1.5">
        <Label htmlFor="profile-email">Account email</Label>
        <Input id="profile-email" value={profile.email} disabled />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="full-name">Full name</Label>
          <Input
            id="full-name"
            placeholder="Alex Morgan"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="experience-level">Career stage</Label>
          <Select
            id="experience-level"
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
          >
            <option value="">Select stage</option>
            {EXPERIENCE_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="target-role">Target role</Label>
        <Input
          id="target-role"
          placeholder="e.g. Software Engineer Intern, Frontend Engineer"
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
        />
      </div>

      <div className="pt-1">
        <Button
          type="submit"
          variant="primary"
          disabled={updateProfileMutation.isPending}
        >
          {updateProfileMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save profile"
          )}
        </Button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await fetch("/api/profile");
      if (!res.ok) throw new Error("Failed to load profile");
      return res.json() as Promise<{ profile: Profile }>;
    },
  });

  const tokensQuery = useQuery({
    queryKey: ["integration-tokens"],
    queryFn: async () => {
      const res = await fetch("/api/tokens");
      if (!res.ok) throw new Error("Failed to load integration tokens");
      return res.json() as Promise<{ tokens: IntegrationToken[] }>;
    },
  });

  const [tokenName, setTokenName] = useState("");
  const [newRawToken, setNewRawToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  const createTokenMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch("/api/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create token");
      return json as { token: IntegrationToken; rawToken: string };
    },
    onSuccess: (data) => {
      setNewRawToken(data.rawToken);
      setTokenName("");
      toast.success("Extension API token created");
      queryClient.invalidateQueries({ queryKey: ["integration-tokens"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const revokeTokenMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tokens?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to revoke token");
      return json;
    },
    onSuccess: () => {
      toast.success("Token revoked");
      queryClient.invalidateQueries({ queryKey: ["integration-tokens"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deleteConfirmation }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete account");
      return json;
    },
    onSuccess: () => {
      toast.success("Your account and all data have been deleted.");
      router.push("/");
      router.refresh();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleTokenSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tokenName.trim()) return;
    createTokenMutation.mutate(tokenName.trim());
  }

  async function copyToken() {
    if (!newRawToken) return;
    await navigator.clipboard.writeText(newRawToken);
    setCopied(true);
    toast.success("Token copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Manage your profile preferences, browser extension API tokens, and data privacy.
        </p>
      </div>

      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-orange-500" />
            <CardTitle>Profile Details</CardTitle>
          </div>
          <CardDescription>
            Customize your search target so your workspace reflects your goals.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profileQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : profileQuery.data?.profile ? (
            <ProfileForm
              key={profileQuery.data.profile.updated_at}
              profile={profileQuery.data.profile}
            />
          ) : null}
        </CardContent>
      </Card>

      {/* Browser Extension Integration API Tokens */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-orange-500" />
              <CardTitle>Browser Extension Integration</CardTitle>
            </div>
            <CardDescription className="mt-1">
              Connect the Chrome/Edge extension in one click, or manage active extension connections below.
            </CardDescription>
          </div>
          <Link
            href="/connect-extension"
            className="inline-flex h-9.5 shrink-0 items-center rounded-xl bg-orange-500 px-4 text-sm font-medium text-white shadow-xs hover:bg-orange-600 transition-colors"
          >
            1-Click Connect Extension
          </Link>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleTokenSubmit} className="flex flex-col gap-2.5 sm:flex-row max-w-lg">
            <Input
              placeholder="Token label (e.g. Chrome Extension - Laptop)"
              value={tokenName}
              onChange={(e) => setTokenName(e.target.value)}
              required
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={createTokenMutation.isPending}
            >
              {createTokenMutation.isPending ? "Generating..." : "Create token"}
            </Button>
          </form>

          {newRawToken ? (
            <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 space-y-2 max-w-xl">
              <p className="text-xs font-semibold text-orange-900">
                Copy your new API token now — it will not be shown again:
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs font-mono text-zinc-900">
                  {newRawToken}
                </code>
                <Button type="button" size="sm" variant="secondary" onClick={copyToken}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            {tokensQuery.isLoading ? (
              <Skeleton className="h-14 w-full max-w-xl" />
            ) : (tokensQuery.data?.tokens ?? []).length === 0 ? (
              <p className="text-xs text-zinc-500">
                No active integration tokens yet.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 max-w-xl">
                {tokensQuery.data?.tokens.map((tok) => (
                  <div
                    key={tok.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-900">
                        {tok.name}
                      </p>
                      <p className="text-xs font-mono text-zinc-500">
                        {tok.token_prefix}•••• • Created {formatDate(tok.created_at)}
                        {tok.last_used_at
                          ? ` • Last used ${formatDate(tok.last_used_at)}`
                          : ""}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => revokeTokenMutation.mutate(tok.id)}
                      disabled={revokeTokenMutation.isPending}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      Revoke
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Extension Download & Setup Manual */}
      <ExtensionManualCard showConnectLink />

      {/* Danger Zone: Account Data Deletion */}
      <Card className="border-rose-200/80">
        <CardHeader>
          <div className="flex items-center gap-2 text-rose-700">
            <ShieldAlert className="h-4 w-4" />
            <CardTitle className="text-rose-900">Delete Account & Data</CardTitle>
          </div>
          <CardDescription>
            Permanently remove your ApplyFlow account, applications, follow-ups, activity history, and uploaded resumes. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            variant="softDanger"
            onClick={() => {
              setDeleteConfirmation("");
              setDeleteDialogOpen(true);
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete my account and all data
          </Button>
        </CardContent>
      </Card>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Confirm permanent account deletion"
        description="All applications, follow-ups, resume files, and profile data will be permanently erased."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="confirm-delete">
              Type <span className="font-mono font-semibold">DELETE</span> to confirm
            </Label>
            <Input
              id="confirm-delete"
              value={deleteConfirmation}
              onChange={(e) => setDeleteConfirmation(e.target.value)}
              placeholder="DELETE"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleteAccountMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={
                deleteConfirmation !== "DELETE" || deleteAccountMutation.isPending
              }
              onClick={() => deleteAccountMutation.mutate()}
            >
              {deleteAccountMutation.isPending ? "Deleting..." : "Permanently delete"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
