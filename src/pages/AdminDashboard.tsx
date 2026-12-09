import { useState, useEffect, useCallback } from "react";
import {
  Users, AlertTriangle, BarChart3, Shield, Settings, Search,
  ChevronRight, LogOut, CheckCircle, XCircle, Eye, Ban, UserCheck,
  Bell, Flag, Activity, Crown, BadgeCheck, Globe, Menu, X,
  ArrowLeft, Trash2, Lock, FileText, Zap
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/lib/auth";
import { COUNTRIES } from "@/constants/countries";
import { toast } from "sonner";

interface AdminStats {
  totalUsers: number;
  activeToday: number;
  newThisWeek: number;
  totalMatches: number;
  pendingReports: number;
  verifiedUsers: number;
  premiumUsers: number;
  suspendedUsers: number;
  bannedUsers: number;
  totalMessages: number;
}

interface AdminUser {
  id: string;
  email: string;
  username: string;
  first_name: string | null;
  country: string | null;
  verified: boolean;
  premium: boolean;
  suspended: boolean;
  banned: boolean;
  onboarding_completed: boolean;
  last_active_at: string | null;
  photos: string[] | null;
  created_at?: string;
}

interface AdminReport {
  id: string;
  reporter_id: string;
  reported_id: string;
  reason: string;
  details: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
  reporter?: { username: string; email: string };
  reported?: { username: string; email: string; photos?: string[] };
}

interface AdminRole {
  id: string;
  user_id: string;
  role: string;
  created_at: string;
}

type AdminSection = "dashboard" | "users" | "reports" | "verifications" | "notifications" | "flags" | "roles" | "audit" | "settings";

function formatTime(iso: string | null) {
  if (!iso) return "Never";
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(iso).toLocaleDateString();
}

const PLACEHOLDER = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [adminRole, setAdminRole] = useState<string>("");
  const [section, setSection] = useState<AdminSection>("dashboard");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [flags, setFlags] = useState<{ name: string; enabled: boolean; description: string }[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showMenu, setShowMenu] = useState(false);
  const [auditLogs, setAuditLogs] = useState<Record<string, unknown>[]>([]);
  const [notifTarget, setNotifTarget] = useState("all");
  const [notifTitle, setNotifTitle] = useState("");
  const [notifBody, setNotifBody] = useState("");
  const [appSettings, setAppSettings] = useState<Record<string, string>>({});
  const [savingSettings, setSavingSettings] = useState(false);

  // Check admin status via secure RPC + fallback direct query
  useEffect(() => {
    if (!user) { setIsAdmin(false); setLoading(false); return; }
    
    const checkAdmin = async () => {
      // Try RPC first (SECURITY DEFINER bypasses RLS)
      const { data: rpcData, error: rpcError } = await supabase.rpc("get_my_admin_role");
      console.log("[Admin] RPC check:", { rpcData, rpcError, userId: user.id });
      
      if (!rpcError && rpcData) {
        setIsAdmin(true);
        setAdminRole(rpcData);
        setLoading(false);
        return;
      }
      
      // Fallback: direct table query
      const { data, error } = await supabase
        .from("admin_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();
      
      console.log("[Admin] Direct query:", { data, error, userId: user.id });
      
      if (data?.role) {
        setIsAdmin(true);
        setAdminRole(data.role);
      } else {
        setIsAdmin(false);
      }
      setLoading(false);
    };
    
    checkAdmin();
  }, [user]);

  const logAdminAction = useCallback(async (action: string, targetType: string, targetId: string, details: Record<string, unknown> = {}) => {
    if (!user) return;
    await supabase.from("audit_logs").insert({
      admin_id: user.id,
      action,
      target_type: targetType,
      target_id: targetId,
      details,
    });
  }, [user]);

  const loadStats = useCallback(async () => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const weekStart = new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString();

    const [total, today, week, matches, reports, verified, premium, suspended, banned, messages] = await Promise.all([
      supabase.from("user_profiles").select("id", { count: "exact", head: true }),
      supabase.from("user_profiles").select("id", { count: "exact", head: true }).gte("last_active_at", todayStart),
      supabase.from("user_profiles").select("id", { count: "exact", head: true }).gte("created_at", weekStart),
      supabase.from("matches").select("id", { count: "exact", head: true }),
      supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("user_profiles").select("id", { count: "exact", head: true }).eq("verified", true),
      supabase.from("user_profiles").select("id", { count: "exact", head: true }).eq("premium", true),
      supabase.from("user_profiles").select("id", { count: "exact", head: true }).eq("suspended", true),
      supabase.from("user_profiles").select("id", { count: "exact", head: true }).eq("banned", true),
      supabase.from("messages").select("id", { count: "exact", head: true }),
    ]);

    setStats({
      totalUsers: total.count || 0,
      activeToday: today.count || 0,
      newThisWeek: week.count || 0,
      totalMatches: matches.count || 0,
      pendingReports: reports.count || 0,
      verifiedUsers: verified.count || 0,
      premiumUsers: premium.count || 0,
      suspendedUsers: suspended.count || 0,
      bannedUsers: banned.count || 0,
      totalMessages: messages.count || 0,
    });
  }, []);

  const loadUsers = useCallback(async (q = "") => {
    let query = supabase
      .from("user_profiles")
      .select("id, email, username, first_name, country, verified, premium, suspended, banned, onboarding_completed, last_active_at, photos")
      .order("last_active_at", { ascending: false })
      .limit(50);

    if (q) {
      query = query.or(`email.ilike.%${q}%,username.ilike.%${q}%,first_name.ilike.%${q}%`);
    }

    const { data } = await query;
    setUsers((data as AdminUser[]) || []);
  }, []);

  const loadReports = useCallback(async () => {
    const { data } = await supabase
      .from("reports")
      .select("*, reporter:user_profiles!reporter_id(username, email), reported:user_profiles!reported_id(username, email, photos)")
      .order("created_at", { ascending: false })
      .limit(50);

    setReports((data as AdminReport[]) || []);
  }, []);

  const loadFlags = useCallback(async () => {
    const { data } = await supabase.from("feature_flags").select("*").order("name");
    setFlags((data as { name: string; enabled: boolean; description: string }[]) || []);
  }, []);

  const loadRoles = useCallback(async () => {
    const { data, error } = await supabase.from("admin_roles").select("user_id, role, created_at").order("created_at", { ascending: false });
    if (error) { toast.error("Could not load admin roles"); return; }
    setRoles((data || []).map((row) => ({ ...row, id: row.user_id })) as AdminRole[]);
  }, []);

  const loadAppSettings = useCallback(async () => {
    const { data } = await supabase.from("app_settings").select("key, value").order("key");
    if (data) {
      const s: Record<string, string> = {};
      data.forEach((r: { key: string; value: unknown }) => { s[r.key] = String(r.value).replace(/^"|"$/g, ""); });
      setAppSettings(s);
    }
  }, []);

  const saveAppSetting = async (key: string, value: string) => {
    setSavingSettings(true);
    const jsonValue = key.includes("enabled") || key.includes("premium") ? (value === "true" ? true : false) : isNaN(Number(value)) ? `"${value}"` : Number(value);
    const { error } = await supabase.from("app_settings").upsert({ key, value: jsonValue, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) {
      toast.error(error.message || "Could not save setting");
    } else {
      await logAdminAction("update_app_setting", "app_setting", key, { value });
      toast.success(`Setting "${key}" updated`);
    }
    setSavingSettings(false);
  };

  const loadAuditLogs = useCallback(async () => {
    const { data } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    setAuditLogs((data as Record<string, unknown>[]) || []);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    loadStats();
    if (section === "users") loadUsers(search);
    if (section === "reports") loadReports();
    if (section === "flags") loadFlags();
    if (section === "settings") loadAppSettings();
    if (section === "roles") loadRoles();
    if (section === "audit") loadAuditLogs();
  }, [isAdmin, section, loadStats, loadUsers, loadReports, loadFlags, loadRoles, loadAuditLogs, search]);

  const updateUser = async (userId: string, updates: Partial<AdminUser>, action: string) => {
    const { error } = await supabase.from("user_profiles").update(updates).eq("id", userId);
    if (!error) {
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, ...updates } : u));
      await logAdminAction(action, "user", userId, updates as Record<string, unknown>);
      toast.success(`User ${action} successfully`);
    } else {
      toast.error("Action failed");
    }
  };

  const resolveReport = async (reportId: string, status: string, notes: string) => {
    const { error } = await supabase
      .from("reports")
      .update({ status, admin_notes: notes, resolved_by: user?.id, resolved_at: new Date().toISOString() })
      .eq("id", reportId);
    if (!error) {
      setReports((prev) => prev.map((r) => r.id === reportId ? { ...r, status, admin_notes: notes } : r));
      await logAdminAction("resolve_report", "report", reportId, { status });
      toast.success("Report resolved");
    }
  };

  const toggleFlag = async (name: string, enabled: boolean) => {
    const { error } = await supabase.from("feature_flags").update({ enabled, updated_at: new Date().toISOString() }).eq("name", name);
    if (!error) {
      setFlags((prev) => prev.map((f) => f.name === name ? { ...f, enabled } : f));
      await logAdminAction("toggle_feature_flag", "feature_flag", name, { enabled });
      toast.success(`Feature "${name}" ${enabled ? "enabled" : "disabled"}`);
    }
  };

  const sendNotification = async () => {
    if (!notifTitle.trim() || !notifBody.trim()) return toast.error("Fill in all fields");
    const { data: targetUsers } = await supabase.from("user_profiles").select("id").eq("suspended", false).eq("banned", false);
    const userIds = (targetUsers || []).map((u: { id: string }) => u.id);

    const notifs = userIds.map((userId: string) => ({
      user_id: userId,
      type: "system",
      title: notifTitle,
      body: notifBody,
    }));

    const batchSize = 100;
    for (let i = 0; i < notifs.length; i += batchSize) {
      await supabase.from("notifications").insert(notifs.slice(i, i + batchSize));
    }

    await logAdminAction("send_bulk_notification", "notification", "all", { title: notifTitle, body: notifBody, target: notifTarget });
    toast.success(`Notification sent to ${userIds.length} users!`);
    setNotifTitle("");
    setNotifBody("");
  };

  const handleLogout = async () => {
    try { await authService.signOut(); } catch {}
    logout();
  };

  const NAV_ITEMS: { id: AdminSection; icon: React.ElementType; label: string; badge?: number }[] = [
    { id: "dashboard", icon: BarChart3, label: "Dashboard" },
    { id: "users", icon: Users, label: "Users", badge: stats?.totalUsers },
    { id: "reports", icon: AlertTriangle, label: "Reports", badge: stats?.pendingReports },
    { id: "verifications", icon: BadgeCheck, label: "Verifications" },
    { id: "notifications", icon: Bell, label: "Notifications" },
    { id: "flags", icon: Zap, label: "Feature Flags" },
    { id: "roles", icon: Crown, label: "Admin Roles" },
    { id: "audit", icon: FileText, label: "Audit Log" },
    { id: "settings", icon: Settings, label: "App Settings" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-5">
          <Lock size={36} className="text-red-500" />
        </div>
        <h1 className="text-2xl font-black text-gray-900 mb-2">Access Denied</h1>
        <p className="text-gray-500 mb-6">You don't have admin privileges.</p>
        <a href="/" className="gradient-brand text-white px-6 py-3 rounded-2xl font-semibold hover:opacity-90 transition-opacity">
          Back to Spark Dating
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 shadow-sm min-h-screen">
        <div className="p-6 border-b border-gray-100">
          <h1 className="text-xl font-black bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">spark admin</h1>
          <p className="text-xs text-gray-400 mt-0.5 capitalize">{adminRole.replace("_", " ")}</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ id, icon: Icon, label, badge }) => (
            <button
              key={id}
              onClick={() => setSection(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                section === id ? "gradient-brand text-white shadow-sm" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Icon size={16} />
              {label}
              {badge !== undefined && badge > 0 && (
                <span className={`ml-auto text-xs font-bold px-1.5 py-0.5 rounded-full ${section === id ? "bg-white/20 text-white" : "bg-red-100 text-red-600"}`}>
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-100">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors">
            <LogOut size={16} /> Log Out
          </button>
          <a href="/" className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-gray-50 transition-colors mt-1">
            <ArrowLeft size={16} /> Back to App
          </a>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-100 shadow-sm px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-black bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">spark admin</h1>
        <button onClick={() => setShowMenu(!showMenu)} className="p-2 hover:bg-gray-100 rounded-xl">
          {showMenu ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      {showMenu && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={() => setShowMenu(false)}>
          <div className="absolute right-0 top-0 h-full w-64 bg-white shadow-2xl p-4 pt-16" onClick={(e) => e.stopPropagation()}>
            <nav className="space-y-1">
              {NAV_ITEMS.map(({ id, icon: Icon, label, badge }) => (
                <button
                  key={id}
                  onClick={() => { setSection(id); setShowMenu(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    section === id ? "gradient-brand text-white" : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                  {badge !== undefined && badge > 0 && (
                    <span className="ml-auto bg-red-100 text-red-600 text-xs font-bold px-1.5 py-0.5 rounded-full">{badge}</span>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 min-h-screen lg:pt-0 pt-14">
        <div className="max-w-5xl mx-auto p-4 lg:p-8">

          {/* DASHBOARD */}
          {section === "dashboard" && stats && (
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-6">Dashboard</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
                {[
                  { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-purple-600", bg: "bg-purple-50" },
                  { label: "Active Today", value: stats.activeToday, icon: Activity, color: "text-green-600", bg: "bg-green-50" },
                  { label: "New This Week", value: stats.newThisWeek, icon: Globe, color: "text-blue-600", bg: "bg-blue-50" },
                  { label: "Total Matches", value: stats.totalMatches, icon: Zap, color: "text-yellow-600", bg: "bg-yellow-50" },
                  { label: "Pending Reports", value: stats.pendingReports, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50" },
                  { label: "Verified Users", value: stats.verifiedUsers, icon: BadgeCheck, color: "text-blue-600", bg: "bg-blue-50" },
                  { label: "Premium Users", value: stats.premiumUsers, icon: Crown, color: "text-yellow-600", bg: "bg-yellow-50" },
                  { label: "Total Messages", value: stats.totalMessages, icon: Bell, color: "text-pink-600", bg: "bg-pink-50" },
                ].map(({ label, value, icon: Icon, color, bg }) => (
                  <div key={label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                    <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
                      <Icon size={18} className={color} />
                    </div>
                    <p className="text-2xl font-black text-gray-900">{value.toLocaleString()}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{label}</p>
                  </div>
                ))}
              </div>

              {/* Quick actions */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Review Reports", count: stats.pendingReports, action: () => setSection("reports"), color: "border-red-200 text-red-600" },
                  { label: "Manage Users", count: stats.suspendedUsers + stats.bannedUsers, action: () => setSection("users"), color: "border-purple-200 text-purple-600" },
                  { label: "Feature Flags", count: 0, action: () => setSection("flags"), color: "border-blue-200 text-blue-600" },
                  { label: "Send Notification", count: 0, action: () => setSection("notifications"), color: "border-green-200 text-green-600" },
                ].map(({ label, count, action, color }) => (
                  <button key={label} onClick={action} className={`bg-white rounded-2xl p-4 shadow-sm border-2 ${color} text-left hover:shadow-md transition-shadow`}>
                    <p className="font-bold text-sm mb-1">{label}</p>
                    {count > 0 && <p className="text-xs opacity-70">{count} pending</p>}
                    <ChevronRight size={16} className="mt-2 opacity-50" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* USERS */}
          {section === "users" && (
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-4">User Management</h2>
              <div className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100 mb-4 flex items-center gap-3">
                <Search size={16} className="text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email, username..."
                  className="flex-1 text-sm text-gray-800 outline-none placeholder-gray-400"
                />
                <button onClick={() => loadUsers(search)} className="gradient-brand text-white text-xs font-semibold px-3 py-1.5 rounded-xl">
                  Search
                </button>
              </div>

              <div className="space-y-3">
                {users.map((u) => {
                  const countryObj = COUNTRIES.find((c) => c.code === u.country);
                  return (
                    <div key={u.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
                      <img
                        src={u.photos?.[0] || PLACEHOLDER}
                        alt=""
                        className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-semibold text-gray-900 text-sm truncate">{u.first_name || u.username}</span>
                          {u.verified && <BadgeCheck size={13} className="text-blue-500 flex-shrink-0" />}
                          {u.premium && <Crown size={13} className="text-yellow-500 flex-shrink-0" />}
                          {u.suspended && <span className="text-xs bg-orange-100 text-orange-600 font-medium px-1.5 py-0.5 rounded-md">Suspended</span>}
                          {u.banned && <span className="text-xs bg-red-100 text-red-600 font-medium px-1.5 py-0.5 rounded-md">Banned</span>}
                        </div>
                        <p className="text-xs text-gray-400 truncate">{u.email}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {countryObj && <span className="text-xs text-gray-400">{countryObj.flag} {countryObj.name}</span>}
                          <span className="text-xs text-gray-300">·</span>
                          <span className="text-xs text-gray-400">{formatTime(u.last_active_at)}</span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        {!u.verified && (
                          <button
                            onClick={() => updateUser(u.id, { verified: true }, "verify_user")}
                            className="text-xs text-blue-600 font-semibold hover:text-blue-700 flex items-center gap-1"
                          >
                            <UserCheck size={12} /> Verify
                          </button>
                        )}
                        {!u.suspended && !u.banned && (
                          <button
                            onClick={() => updateUser(u.id, { suspended: true }, "suspend_user")}
                            className="text-xs text-orange-600 font-semibold hover:text-orange-700 flex items-center gap-1"
                          >
                            <Ban size={12} /> Suspend
                          </button>
                        )}
                        {u.suspended && (
                          <button
                            onClick={() => updateUser(u.id, { suspended: false }, "unsuspend_user")}
                            className="text-xs text-green-600 font-semibold hover:text-green-700 flex items-center gap-1"
                          >
                            <CheckCircle size={12} /> Unsuspend
                          </button>
                        )}
                        {!u.banned && (
                          <button
                            onClick={() => {
                              if (window.confirm("Are you sure you want to ban this user?")) {
                                updateUser(u.id, { banned: true, suspended: true }, "ban_user");
                              }
                            }}
                            className="text-xs text-red-600 font-semibold hover:text-red-700 flex items-center gap-1"
                          >
                            <XCircle size={12} /> Ban
                          </button>
                        )}
                        {u.banned && (
                          <button
                            onClick={() => updateUser(u.id, { banned: false, suspended: false }, "unban_user")}
                            className="text-xs text-green-600 font-semibold hover:text-green-700 flex items-center gap-1"
                          >
                            <CheckCircle size={12} /> Unban
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {users.length === 0 && (
                  <div className="text-center py-12 text-gray-400 text-sm">No users found</div>
                )}
              </div>
            </div>
          )}

          {/* REPORTS */}
          {section === "reports" && (
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-4">Reports</h2>
              <div className="space-y-4">
                {reports.map((r) => (
                  <div key={r.id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            r.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                            r.status === "resolved" ? "bg-green-100 text-green-700" :
                            "bg-gray-100 text-gray-600"
                          }`}>
                            {r.status}
                          </span>
                          <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">{r.reason}</span>
                        </div>
                        <p className="text-sm font-semibold text-gray-800">
                          <span className="text-gray-400">Reporter:</span> {r.reporter?.username || r.reporter_id.slice(0, 8)}
                        </p>
                        <p className="text-sm text-gray-800">
                          <span className="text-gray-400">Reported:</span>{" "}
                          <span className="font-semibold text-red-600">{r.reported?.username || r.reported_id.slice(0, 8)}</span>
                        </p>
                        {r.details && <p className="text-xs text-gray-500 mt-2 leading-relaxed">{r.details}</p>}
                        <p className="text-xs text-gray-400 mt-1">{formatTime(r.created_at)}</p>
                      </div>
                      <Flag size={18} className="text-red-400 flex-shrink-0" />
                    </div>
                    {r.status === "pending" && (
                      <div className="flex gap-2 pt-3 border-t border-gray-50">
                        <button
                          onClick={() => resolveReport(r.id, "resolved", "Reviewed and resolved by admin")}
                          className="flex-1 bg-green-50 text-green-700 text-xs font-semibold py-2 rounded-xl hover:bg-green-100 transition-colors"
                        >
                          ✓ Resolve
                        </button>
                        <button
                          onClick={() => resolveReport(r.id, "dismissed", "Dismissed — no action needed")}
                          className="flex-1 bg-gray-50 text-gray-600 text-xs font-semibold py-2 rounded-xl hover:bg-gray-100 transition-colors"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={async () => {
                            await updateUser(r.reported_id, { suspended: true }, "suspend_from_report");
                            await resolveReport(r.id, "actioned", "User suspended due to report");
                          }}
                          className="flex-1 bg-orange-50 text-orange-700 text-xs font-semibold py-2 rounded-xl hover:bg-orange-100 transition-colors"
                        >
                          Suspend
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {reports.length === 0 && (
                  <div className="text-center py-12 text-gray-400 text-sm">No reports found</div>
                )}
              </div>
            </div>
          )}

          {/* VERIFICATIONS */}
          {section === "verifications" && (
            <VerificationsSection logAdminAction={logAdminAction} />
          )}

          {/* NOTIFICATIONS */}
          {section === "notifications" && (
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-4">Send Notification</h2>
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-semibold text-gray-700 mb-2 block">Target Audience</label>
                    <select
                      value={notifTarget}
                      onChange={(e) => setNotifTarget(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-700 outline-none border-2 border-transparent focus:border-purple-400"
                    >
                      <option value="all">All Users</option>
                      <option value="verified">Verified Users Only</option>
                      <option value="premium">Premium Users Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-700 mb-2 block">Title</label>
                    <input
                      type="text"
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder="Notification title"
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-800 outline-none border-2 border-transparent focus:border-purple-400"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-700 mb-2 block">Message</label>
                    <textarea
                      value={notifBody}
                      onChange={(e) => setNotifBody(e.target.value)}
                      placeholder="Notification message body"
                      rows={4}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-800 outline-none border-2 border-transparent focus:border-purple-400 resize-none"
                    />
                  </div>
                  <button
                    onClick={sendNotification}
                    disabled={!notifTitle.trim() || !notifBody.trim()}
                    className="w-full gradient-brand text-white font-bold py-3.5 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    Send to {notifTarget === "all" ? "All Users" : notifTarget === "verified" ? "Verified Users" : "Premium Users"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* FEATURE FLAGS */}
          {section === "flags" && (
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-4">Feature Flags</h2>
              <div className="space-y-3">
                {flags.map((f) => (
                  <div key={f.name} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-900 text-sm capitalize">{f.name.replace(/_/g, " ")}</p>
                      {f.description && <p className="text-xs text-gray-400 mt-0.5">{f.description}</p>}
                    </div>
                    <button
                      onClick={() => toggleFlag(f.name, !f.enabled)}
                      className={`w-12 h-6 rounded-full relative transition-all ${f.enabled ? "gradient-brand" : "bg-gray-200"}`}
                    >
                      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${f.enabled ? "left-6" : "left-0.5"}`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ADMIN ROLES */}
          {section === "roles" && adminRole === "super_admin" && (
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-4">Admin Roles</h2>
              <div className="space-y-3 mb-6">
                {roles.map((r) => (
                  <div key={r.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{r.user_id}</p>
                      <p className="text-xs text-purple-600 font-medium capitalize mt-0.5">{r.role.replace("_", " ")}</p>
                      <p className="text-xs text-gray-400">{formatTime(r.created_at)}</p>
                    </div>
                    <button
                      onClick={async () => {
                        if (window.confirm("Remove this admin role?")) {
                          await supabase.from("admin_roles").delete().eq("user_id", r.user_id);
                          await logAdminAction("remove_admin_role", "admin_role", r.user_id, { role: r.role });
                          setRoles((prev) => prev.filter((x) => x.id !== r.id));
                          toast.success("Role removed");
                        }
                      }}
                      className="text-xs text-red-500 font-semibold hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <AddAdminRole onAdd={async (email, role) => {
                const { data: targetUser } = await supabase.from("user_profiles").select("id").eq("email", email).maybeSingle();
                if (!targetUser) return toast.error("User not found");
                const { error } = await supabase.from("admin_roles").upsert({ user_id: targetUser.id, role });
                if (!error) {
                  toast.success(`Admin role assigned to ${email}`);
                  await logAdminAction("assign_admin_role", "user", targetUser.id, { role });
                  loadRoles();
                } else {
                  toast.error("Failed to assign role");
                }
              }} />
            </div>
          )}

          {section === "roles" && adminRole !== "super_admin" && (
            <div className="text-center py-12 text-gray-400">Only Super Admins can manage roles.</div>
          )}

          {/* APP SETTINGS */}
          {section === "settings" && (
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-4">App Settings</h2>

              {/* Global Premium Toggle */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-bold text-gray-900 text-sm">🌐 Global Premium Mode</p>
                    <p className="text-xs text-gray-400 mt-0.5">When OFF, all premium features are FREE for everyone</p>
                  </div>
                  <button
                    onClick={() => {
                      const newVal = appSettings["global_premium_enabled"] === "true" ? "false" : "true";
                      setAppSettings(prev => ({ ...prev, global_premium_enabled: newVal }));
                      saveAppSetting("global_premium_enabled", newVal);
                    }}
                    className={`w-14 h-7 rounded-full relative transition-all ${appSettings["global_premium_enabled"] === "true" ? "gradient-brand" : "bg-gray-200"}`}
                  >
                    <span className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-all ${appSettings["global_premium_enabled"] === "true" ? "left-8" : "left-1"}`} />
                  </button>
                </div>
                <div className={`text-xs font-bold px-3 py-1.5 rounded-xl inline-block ${appSettings["global_premium_enabled"] === "true" ? "bg-purple-50 text-purple-600" : "bg-green-50 text-green-600"}`}>
                  {appSettings["global_premium_enabled"] === "true" ? "✓ Premium enforced — users must subscribe" : "🆓 FREE MODE — all features unlocked for everyone"}
                </div>
              </div>

              {/* Support WhatsApp */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
                <p className="font-bold text-gray-900 text-sm mb-3">📞 Support WhatsApp Number</p>
                <p className="text-xs text-gray-400 mb-3">Include country code, no spaces or dashes (e.g. 255712345678)</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={appSettings["support_whatsapp"] || ""}
                    onChange={e => setAppSettings(prev => ({ ...prev, support_whatsapp: e.target.value }))}
                    placeholder="255712345678"
                    className="flex-1 px-4 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
                  />
                  <button
                    onClick={() => saveAppSetting("support_whatsapp", appSettings["support_whatsapp"] || "")}
                    disabled={savingSettings}
                    className="gradient-brand text-white font-semibold px-4 py-3 rounded-xl text-sm hover:opacity-90 disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </div>

              {/* App Download URL */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
                <p className="font-bold text-gray-900 text-sm mb-1">📱 App Download URL</p>
                <p className="text-xs text-gray-400 mb-3">Direct link to APK or app store listing</p>
                <div className="flex gap-2 mb-3">
                  <input
                    type="url"
                    value={appSettings["app_download_url"] || ""}
                    onChange={e => setAppSettings(prev => ({ ...prev, app_download_url: e.target.value }))}
                    placeholder="https://example.com/spark.apk"
                    className="flex-1 px-4 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
                  />
                  <button
                    onClick={() => saveAppSetting("app_download_url", appSettings["app_download_url"] || "")}
                    disabled={savingSettings}
                    className="gradient-brand text-white font-semibold px-4 py-3 rounded-xl text-sm hover:opacity-90 disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={appSettings["app_version"] || ""}
                    onChange={e => setAppSettings(prev => ({ ...prev, app_version: e.target.value }))}
                    placeholder="App version (e.g. 1.0.0)"
                    className="flex-1 px-4 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
                  />
                  <button
                    onClick={() => saveAppSetting("app_version", appSettings["app_version"] || "")}
                    disabled={savingSettings}
                    className="gradient-brand text-white font-semibold px-4 py-3 rounded-xl text-sm hover:opacity-90 disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </div>

              {/* Daily Message Limit */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <p className="font-bold text-gray-900 text-sm mb-1">💬 Free User Daily Message Limit</p>
                <p className="text-xs text-gray-400 mb-3">Set to 0 for unlimited. Only applies when global premium is ON.</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    value={appSettings["daily_message_limit_free"] || "20"}
                    onChange={e => setAppSettings(prev => ({ ...prev, daily_message_limit_free: e.target.value }))}
                    className="flex-1 px-4 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
                  />
                  <button
                    onClick={() => saveAppSetting("daily_message_limit_free", appSettings["daily_message_limit_free"] || "20")}
                    disabled={savingSettings}
                    className="gradient-brand text-white font-semibold px-4 py-3 rounded-xl text-sm hover:opacity-90 disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* AUDIT LOG */}
          {section === "audit" && (
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-4">Audit Log</h2>
              <div className="space-y-2">
                {auditLogs.map((log, i) => (
                  <div key={i} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-gray-800 capitalize">{(log.action as string)?.replace(/_/g, " ")}</p>
                      <span className="text-xs text-gray-400">{formatTime(log.created_at as string)}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {log.target_type as string}: {(log.target_id as string)?.slice(0, 12)}...
                    </p>
                  </div>
                ))}
                {auditLogs.length === 0 && <div className="text-center py-12 text-gray-400 text-sm">No audit logs yet</div>}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function VerificationsSection({ logAdminAction }: { logAdminAction: (action: string, target: string, id: string, details?: Record<string, unknown>) => Promise<void> }) {
  const [verifications, setVerifications] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    supabase.from("verifications")
      .select("*, user_profiles(username, email, first_name)")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => setVerifications((data as Record<string, unknown>[]) || []));
  }, []);

  const decide = async (v: Record<string, unknown>, approved: boolean) => {
    const status = approved ? "approved" : "rejected";
    await supabase.from("verifications").update({ status, updated_at: new Date().toISOString() }).eq("id", v.id);
    if (approved) {
      await supabase.from("user_profiles").update({ verified: true }).eq("id", v.user_id);
    }
    await logAdminAction(`${status}_verification`, "verification", v.user_id as string, { status });
    setVerifications((prev) => prev.filter((x) => x.id !== v.id));
    toast.success(`Verification ${status}`);
  };

  return (
    <div>
      <h2 className="text-2xl font-black text-gray-900 mb-4">Pending Verifications</h2>
      <div className="space-y-4">
        {verifications.map((v) => {
          const profile = v.user_profiles as Record<string, unknown>;
          return (
            <div key={v.id as string} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 gradient-brand rounded-full flex items-center justify-center">
                  <BadgeCheck size={18} className="text-white" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{profile?.first_name as string || profile?.username as string}</p>
                  <p className="text-xs text-gray-400">{profile?.email as string}</p>
                </div>
              </div>
              {v.selfie_url && (
                <img src={v.selfie_url as string} alt="Selfie" className="w-full rounded-xl object-cover mb-4" style={{ maxHeight: 200 }} />
              )}
              <div className="flex gap-3">
                <button onClick={() => decide(v, true)} className="flex-1 bg-green-50 text-green-700 font-semibold py-2.5 rounded-xl text-sm hover:bg-green-100 transition-colors flex items-center justify-center gap-2">
                  <CheckCircle size={15} /> Approve
                </button>
                <button onClick={() => decide(v, false)} className="flex-1 bg-red-50 text-red-600 font-semibold py-2.5 rounded-xl text-sm hover:bg-red-100 transition-colors flex items-center justify-center gap-2">
                  <XCircle size={15} /> Reject
                </button>
              </div>
            </div>
          );
        })}
        {verifications.length === 0 && <div className="text-center py-12 text-gray-400 text-sm">No pending verifications</div>}
      </div>
    </div>
  );
}

function AddAdminRole({ onAdd }: { onAdd: (email: string, role: string) => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("moderator");
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
      <p className="font-bold text-gray-800 text-sm mb-4">Assign Admin Role</p>
      <div className="space-y-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="User email"
          className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
        >
          <option value="super_admin">Super Admin</option>
          <option value="admin">Admin</option>
          <option value="moderator">Moderator</option>
          <option value="support">Support</option>
        </select>
        <button
          onClick={() => { onAdd(email, role); setEmail(""); }}
          disabled={!email.trim()}
          className="w-full gradient-brand text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          Assign Role
        </button>
      </div>
    </div>
  );
}
