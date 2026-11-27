"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Lock, User, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await loginUser(username, password);
      const redirectTo = new URLSearchParams(window.location.search).get("redirect");
      const destination = redirectTo?.startsWith("/") && !redirectTo.startsWith("//")
        ? redirectTo
        : "/account";
      router.push(destination);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setIsLoading(false);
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
                Welcome Back
              </p>
              <h1 className="font-serif text-3xl font-bold text-ink-900">
                Sign In
              </h1>
              <p className="mt-2 text-sm text-ink-500">
                Access your orders and saved details
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label className="text-ink-700">Email</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <Input
                    type="email"
                    autoComplete="email"
                    className="border-cream-300 bg-cream-50/50 pl-10 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                    placeholder="you@example.com"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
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
                disabled={isLoading}
                className="h-12 w-full bg-gold-500 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600 disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>

            <div className="mt-6 border-t border-cream-200 pt-6 text-center">
              <p className="text-sm text-ink-500">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-medium text-gold-600 transition-colors hover:text-gold-700"
                >
                  Create one
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}