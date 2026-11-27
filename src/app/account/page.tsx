"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MapPin,
  Settings,
  Package,
  LogOut,
  Loader2,
} from "lucide-react";
import {
  validateToken,
  fetchCurrentUser,
  logout,
} from "@/lib/auth";
import { fetchUserOrders } from "@/lib/commerce";
import { getSupabaseClient } from "@/lib/supabase/client";

interface AccountUser {
  id: string;
  name: string;
  email?: string;
}

interface AccountOrder {
  id: string;
  date: string;
  status: string;
  total: number;
  items: number;
}

export default function AccountPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("orders");
  const [user, setUser] = useState<AccountUser | null>(null);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const statusColors: Record<string, string> = {
    delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    shipped: "bg-blue-50 text-blue-700 ring-blue-200",
    processing: "bg-gold-50 text-gold-700 ring-gold-200",
    pending: "bg-cream-100 text-ink-600 ring-cream-300",
    cancelled: "bg-red-50 text-red-700 ring-red-200",
  };

  useEffect(() => {
    async function init() {
      const isValid = await validateToken();
      if (!isValid) {
        router.replace("/login");
        return;
      }

      const userData = await fetchCurrentUser();
      if (!userData) {
        await logout().catch((error: unknown) =>
          console.error("Unable to sign out an expired account session.", error)
        );
        router.replace("/login");
        return;
      }

      setUser(userData);

      try {
        const userOrders = await fetchUserOrders();
        setOrders(userOrders);
      } catch (error) {
        console.error("Failed to load orders", error);
      }

      setLoading(false);
    }

    init();
  }, [router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to sign out.");
      setIsLoggingOut(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const name = formData.get("name") as string;

    try {
      const { data, error } = await getSupabaseClient().auth.updateUser({
        data: { full_name: name },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Unable to load the updated profile.");
      setUser({ ...data.user, name });
      alert("Settings saved!");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gold-500" />
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="pattern-dots absolute inset-0 opacity-30" />

      <div className="relative">
        <div className="mb-8">
          <p className="mb-1 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
            Your Space
          </p>
          <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
            My Account
          </h1>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Sidebar */}
          <aside className="w-full shrink-0 lg:w-72">
            <Card className="border-cream-300 bg-white shadow-sm">
              <CardContent className="p-6">
                <div className="mb-6 flex flex-col items-center text-center">
                  <Avatar className="h-16 w-16 border-2 border-gold-200 ring-2 ring-gold-100">
                    <AvatarFallback className="bg-gold-50 text-lg font-semibold text-gold-700">
                      {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="mt-3 font-serif text-lg font-semibold text-ink-900">
                    {user?.name || "User"}
                  </h3>
                  <p className="text-sm text-ink-500">{user?.email || ""}</p>
                </div>

                <Separator className="mb-4 bg-cream-200" />

                <nav className="space-y-1">
                  {[
                    { id: "orders", icon: Package, label: "Orders" },
                    { id: "addresses", icon: MapPin, label: "Addresses" },
                    { id: "settings", icon: Settings, label: "Settings" },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                          isActive
                            ? "bg-gold-50 text-gold-700 ring-1 ring-gold-200"
                            : "text-ink-600 hover:bg-cream-100 hover:text-gold-600"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </button>
                    );
                  })}

                  <Separator className="my-3 bg-cream-200" />

                  <button
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    {isLoggingOut ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="h-4 w-4" />
                    )}
                    {isLoggingOut ? "Signing out..." : "Sign Out"}
                  </button>
                </nav>
              </CardContent>
            </Card>
          </aside>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              {/* ── Orders ── */}
              <TabsContent value="orders" className="mt-0">
                <h2 className="mb-6 font-serif text-xl font-semibold text-ink-900">
                  Order History
                </h2>
                <div className="grid gap-4">
                  {orders.length === 0 ? (
                    <Card className="border-cream-300 bg-white shadow-sm">
                      <CardContent className="flex flex-col items-center p-12 text-center">
                        <Package className="mb-3 h-10 w-10 text-cream-400" />
                        <p className="font-serif text-lg text-ink-900">
                          No orders yet
                        </p>
                        <p className="mt-1 text-sm text-ink-500">
                          Your completed orders will appear here.
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    orders.map((order) => (
                      <Card
                        key={order.id}
                        className="border-cream-300 bg-white shadow-sm transition-all hover:border-gold-400/50 hover:shadow-md"
                      >
                        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="font-mono font-semibold text-ink-900">
                                {order.id}
                              </span>
                              <Badge
                                className={`${
                                  statusColors[order.status] ||
                                  "bg-cream-100 text-ink-600 ring-cream-300"
                                } rounded-full px-2.5 py-0.5 text-xs font-medium ring-1`}
                              >
                                {order.status?.charAt(0).toUpperCase() +
                                  order.status?.slice(1)}
                              </Badge>
                            </div>
                            <p className="mt-1 text-sm text-ink-500">
                              {order.items} {order.items === 1 ? "item" : "items"} ·{" "}
                              {new Date(order.date).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-serif text-xl font-bold text-gold-600">
                              £{order.total}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-cream-300 bg-white text-ink-800 hover:border-gold-500/60 hover:bg-cream-50 hover:text-gold-700"
                            >
                              View
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* ── Addresses ── */}
              <TabsContent value="addresses" className="mt-0">
                <h2 className="mb-6 font-serif text-xl font-semibold text-ink-900">
                  Saved Addresses
                </h2>
                <Card className="border-cream-300 bg-white shadow-sm">
                  <CardContent className="flex min-h-[160px] flex-col items-center justify-center p-8 text-center">
                    <MapPin className="mb-3 h-8 w-8 text-gold-600" />
                    <p className="font-medium text-ink-900">No saved addresses</p>
                    <p className="mt-1 text-sm text-ink-500">
                      Delivery details are collected securely at checkout and saved with each order.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ── Settings ── */}
              <TabsContent value="settings" className="mt-0">
                <h2 className="mb-6 font-serif text-xl font-semibold text-ink-900">
                  Account Settings
                </h2>
                <Card className="border-cream-300 bg-white shadow-sm">
                  <form onSubmit={handleSaveSettings}>
                    <CardContent className="space-y-5 p-6">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label className="text-ink-700">Full Name</Label>
                          <Input
                            name="name"
                            className="border-cream-300 bg-cream-50/50 text-ink-900 focus-visible:border-gold-500"
                            defaultValue={user?.name || ""}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-ink-700">Email</Label>
                          <Input
                            readOnly
                            className="cursor-not-allowed border-cream-200 bg-cream-100 text-ink-500"
                            defaultValue={user?.email || ""}
                          />
                        </div>
                      </div>

                      <Button
                        type="submit"
                        loading={isSaving}
                        className="bg-gold-500 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600 disabled:opacity-60"
                      >
                        {isSaving ? "Saving..." : "Save Changes"}
                      </Button>
                    </CardContent>
                  </form>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}