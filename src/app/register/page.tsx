"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  getLocationSearch,
  getSafeRedirectPath,
  getServerLocationSearch,
  registerUser,
  subscribeToLocationSearch,
} from "@/lib/auth";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  User,
} from "lucide-react";

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const search = useSyncExternalStore(
    subscribeToLocationSearch,
    getLocationSearch,
    getServerLocationSearch
  );
  const returnTo = getSafeRedirectPath(
    new URLSearchParams(search).get("redirect")
  );
  const router = useRouter();

  const loginHref = `/login?redirect=${encodeURIComponent(returnTo)}`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      const emailRedirectTo = `${window.location.origin}${returnTo}`;
      const result = await registerUser(username, email, password, emailRedirectTo);
      if (result.session) {
        router.replace(returnTo);
        return;
      }

      setSuccess(
        returnTo === "/checkout"
          ? "Check your email to confirm your account. You will return to checkout afterward."
          : "Check your email to confirm your account, then sign in to continue."
      );
      await new Promise((resolve) => window.setTimeout(resolve, 1200));
      router.replace(loginHref);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-[calc(100vh-9rem)] items-center justify-center px-4 py-12 sm:px-6">
      <div className="pattern-dots absolute inset-0 opacity-30" />
      <div className="glow-gold absolute inset-0 opacity-40" />

      <div className="relative w-full max-w-md">
        <Card className="border-cream-300 bg-white shadow-xl shadow-cream-300/30">
          <CardContent className="p-8">
            <div className="mb-8 text-center">
              <p className="mb-2 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
                Join Us
              </p>
              <h1 className="font-serif text-3xl font-bold text-ink-900">
                Create Account
              </h1>
              <p className="mt-2 text-sm text-ink-500">
                Save your orders and checkout faster
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mb-5 flex items-start gap-2 rounded-lg border border-gold-200 bg-gold-50 p-3 text-sm text-gold-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label className="text-ink-700">Username</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <Input
                    className="border-cream-300 bg-cream-50/50 pl-10 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                    placeholder="your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-ink-700">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <Input
                    type="email"
                    className="border-cream-300 bg-cream-50/50 pl-10 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-ink-700">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <Input
                    type="password"
                    className="border-cream-300 bg-cream-50/50 pl-10 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                loading={isSubmitting}
                className="h-12 w-full bg-gold-500 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600 disabled:opacity-60"
              >
                {isSubmitting ? "Creating account..." : "Create Account"}
              </Button>
            </form>

            <div className="mt-6 border-t border-cream-200 pt-6 text-center">
              <p className="text-sm text-ink-500">
                Already have an account?{" "}
                <Link
                  href={loginHref}
                  className="font-medium text-gold-600 transition-colors hover:text-gold-700"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}