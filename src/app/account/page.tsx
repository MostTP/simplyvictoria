"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { MapPin, Settings, Package, LogOut, Loader2 } from "lucide-react";
import { validateToken, fetchCurrentUser, logout, WP_API_URL } from "@/lib/auth";
import { fetchUserOrders } from "@/lib/woo";

export default function AccountPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("orders");
  const [user, setUser] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const statusColors: Record<string, string> = {
    delivered: "bg-emerald-500/10 text-emerald-400",
    shipped: "bg-blue-500/10 text-blue-400",
    processing: "bg-amber-500/10 text-amber-400",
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
        logout();
        router.replace("/login");
        return;
      }

      setUser(userData);

      try {
        const token = localStorage.getItem("jwt_token");
        if (token) {
          const userOrders = await fetchUserOrders(token);
          setOrders(userOrders);
        }
      } catch (error) {
        console.error("Failed to load orders", error);
      }

      setLoading(false);
    }

    init();
  }, [router]);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const name = formData.get("name") as string;

    const token = localStorage.getItem("jwt_token");
    if (!token) return;

    try {
      const res = await fetch(`${WP_API_URL}/wp/v2/users/me`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name }),
      });

      if (res.ok) {
        const updated = await res.json();
        setUser(updated);
        alert("Settings saved!");
      } else {
        alert("Failed to save settings.");
      }
    } catch {
      alert("Something went wrong.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-8 text-3xl font-bold text-white">My Account</h1>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="mb-6 flex flex-col items-center text-center">
              <Avatar className="h-16 w-16 border-2 border-zinc-700">
                <AvatarFallback className="bg-zinc-800 text-lg text-white">
                  {user?.name?.charAt(0)?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <h3 className="mt-3 font-semibold text-white">
                {user?.name || "User"}
              </h3>
              <p className="text-sm text-zinc-500">{user?.email || ""}</p>
            </div>

            <Separator className="mb-4 bg-zinc-800" />

            <nav className="space-y-1">
              <button
                onClick={() => setActiveTab("orders")}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  activeTab === "orders"
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Package className="h-4 w-4" /> Orders
              </button>
              <button
                onClick={() => setActiveTab("addresses")}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  activeTab === "addresses"
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <MapPin className="h-4 w-4" /> Addresses
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  activeTab === "settings"
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Settings className="h-4 w-4" /> Settings
              </button>

              <Separator className="my-2 bg-zinc-800" />

              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-400 transition-colors hover:bg-red-500/10"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            {/* Orders Tab */}
            <TabsContent value="orders" className="mt-0">
              <h2 className="mb-6 text-xl font-semibold text-white">
                Order History
              </h2>
              <div className="grid gap-4">
                {orders.length === 0 ? (
                  <Card className="border-zinc-800 bg-zinc-900">
                    <CardContent className="p-6 text-zinc-400">
                      No orders found yet.
                    </CardContent>
                  </Card>
                ) : (
                  orders.map((order) => (
                    <Card
                      key={order.id}
                      className="border-zinc-800 bg-zinc-900"
                    >
                      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-medium text-white">
                              {order.id}
                            </span>
                            <Badge className={statusColors[order.status] || "bg-zinc-700 text-zinc-300"}>
                              {order.status?.charAt(0).toUpperCase() +
                                order.status?.slice(1)}
                            </Badge>
                          </div>
                          <p className="mt-1 text-sm text-zinc-500">
                            {order.items} items •{" "}
                            {new Date(order.date).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-lg font-bold text-emerald-400">
                            ${order.total}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-zinc-700 bg-zinc-950 text-white hover:bg-zinc-800"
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

            {/* Addresses Tab */}
            <TabsContent value="addresses" className="mt-0">
              <h2 className="mb-6 text-xl font-semibold text-white">
                Saved Addresses
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Card className="border-zinc-800 bg-zinc-900">
                  <CardContent className="p-5">
                    <div className="mb-2 font-medium text-white">Home</div>
                    <p className="text-sm text-zinc-400">123 Main Street</p>
                    <p className="text-sm text-zinc-400">
                      New York, NY 10001
                    </p>
                    <div className="mt-4 flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-zinc-400 hover:text-white"
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-400 hover:text-red-300"
                      >
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-dashed border-zinc-700 bg-zinc-900/50">
                  <CardContent className="flex h-full flex-col items-center justify-center p-5 text-zinc-500">
                    <MapPin className="mb-2 h-6 w-6" />
                    <Button
                      variant="ghost"
                      className="text-zinc-400 hover:text-white"
                    >
                      Add New Address
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Settings Tab */}
            <TabsContent value="settings" className="mt-0">
              <h2 className="mb-6 text-xl font-semibold text-white">
                Account Settings
              </h2>
              <Card className="border-zinc-800 bg-zinc-900">
                <form onSubmit={handleSaveSettings}>
                  <CardContent className="space-y-4 p-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-sm text-zinc-400">
                          Full Name
                        </label>
                        <input
                          name="name"
                          className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-emerald-500"
                          defaultValue={user?.name || ""}
                        />
                      </div>
                      <div>
                        <label className="text-sm text-zinc-400">Email</label>
                        <input
                          readOnly
                          className="mt-1 w-full cursor-not-allowed rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-500"
                          defaultValue={user?.email || ""}
                        />
                      </div>
                    </div>
                    <Button
                      type="submit"
                      disabled={isSaving}
                      className="bg-emerald-500 text-black hover:bg-emerald-400 disabled:opacity-50"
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
  );
}