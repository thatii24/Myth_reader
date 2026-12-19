import React, { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Trash2,
  Crown,
  RefreshCw,
  Pause,
  Play,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  LogOut,
  Search,
  Server,
} from "lucide-react";
import {
  api,
  BackendBookRecord,
  getAuthToken,
  getBackendUrl,
  LibraryStatsRecord,
  MemberRecord,
  MembershipPlanRecord,
  ReadingProgressRecord,
} from "../../lib/api";
import { useStudyStore } from "../../store/useStudyStore";

export const MembersScreen: React.FC = () => {
  const { showToast, navigate } = useStudyStore();

  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [currentUser, setCurrentUser] = useState<MemberRecord | null>(null);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [plans, setPlans] = useState<MembershipPlanRecord[]>([]);
  const [stats, setStats] = useState<LibraryStatsRecord | null>(null);
  const [books, setBooks] = useState<BackendBookRecord[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [memberProgress, setMemberProgress] = useState<ReadingProgressRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  // Login form state
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  // Add member form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"member" | "librarian" | "admin">("member");
  const [newPlanSlug, setNewPlanSlug] = useState("standard");

  // Quick progress logger
  const [logBookId, setLogBookId] = useState("");
  const [logPage, setLogPage] = useState(1);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      await api.health();
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
      setLoading(false);
      return;
    }

    try {
      const planList = await api.memberships.listPlans();
      setPlans(planList);
    } catch {
      // ignore
    }

    if (!getAuthToken()) {
      setCurrentUser(null);
      setLoading(false);
      return;
    }

    try {
      const me = await api.auth.me();
      setCurrentUser(me);
      const [statsRes, booksRes] = await Promise.all([api.progress.stats(), api.books.list()]);
      setStats(statsRes);
      setBooks(booksRes);
      if (booksRes.length > 0 && !logBookId) setLogBookId(booksRes[0].id);

      if (me.role === "admin" || me.role === "librarian") {
        const list = await api.members.list(searchQuery || undefined);
        setMembers(list);
        if (!selectedMemberId && list.length > 0) {
          setSelectedMemberId(list[0].id);
        }
      } else {
        setMembers([me]);
        setSelectedMemberId(me.id);
      }
    } catch {
      api.auth.logout();
      setCurrentUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  useEffect(() => {
    if (!selectedMemberId || !currentUser) return;
    api.progress
      .list(selectedMemberId)
      .then(setMemberProgress)
      .catch(() => setMemberProgress([]));
  }, [selectedMemberId, currentUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await api.auth.login(loginId, loginPassword);
      setCurrentUser(res.member);
      showToast(`Signed in as ${res.member.full_name}`);
      await loadWorkspace();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed");
    }
  };

  const handleLogout = () => {
    api.auth.logout();
    setCurrentUser(null);
    setMembers([]);
    setMemberProgress([]);
    showToast("Signed out of ReadingLife backend");
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.members.create({
        full_name: newFullName,
        username: newUsername,
        email: newEmail,
        password: newPassword,
        role: newRole,
        plan_slug: newPlanSlug,
      });
      showToast(`Created member account for ${newFullName}`);
      setNewFullName("");
      setNewUsername("");
      setNewEmail("");
      setNewPassword("");
      setShowAddForm(false);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create member");
    }
  };

  const handleRemoveMember = async (m: MemberRecord) => {
    try {
      await api.members.remove(m.id);
      showToast(`Removed member ${m.full_name}`);
      if (selectedMemberId === m.id) setSelectedMemberId(null);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not remove member");
    }
  };

  const handleAssignPlan = async (memberId: string, planSlug: string) => {
    try {
      await api.memberships.assign({ member_id: memberId, plan_slug: planSlug });
      showToast(`Updated membership plan to ${planSlug}`);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to assign plan");
    }
  };

  const handleTogglePause = async (m: MemberRecord) => {
    if (!m.active_membership) return;
    const nextStatus = m.active_membership.status === "paused" ? "active" : "paused";
    try {
      await api.memberships.update(m.active_membership.id, { status: nextStatus });
      showToast(`Membership ${nextStatus}`);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update membership");
    }
  };

  const handleRenew = async (m: MemberRecord) => {
    if (!m.active_membership) return;
    try {
      await api.memberships.renew(m.active_membership.id);
      showToast(`Renewed membership for ${m.full_name}`);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to renew membership");
    }
  };

  const handleLogProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId || !logBookId) return;
    try {
      const updated = await api.progress.update(
        logBookId,
        { current_page: Number(logPage), reading_seconds_delta: 300 },
        selectedMemberId
      );
      showToast(`Progress saved: ${updated.percentage.toFixed(2)}% (${updated.status})`);
      const fresh = await api.progress.list(selectedMemberId);
      setMemberProgress(fresh);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update progress");
    }
  };

  const selectedMember = members.find((m) => m.id === selectedMemberId) || null;
  const isStaff = currentUser?.role === "admin" || currentUser?.role === "librarian";

  return (
    <div className="h-full overflow-y-auto px-8 py-7">
      <div className="max-w-[1140px] mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.22em] text-gold-ink uppercase">
              LIBRARY DIRECTORY · POSTGRESQL BACKEND
            </div>
            <h1 className="font-serif font-semibold text-[32px] leading-tight text-ink mt-1">
              Members &amp; Memberships
            </h1>
            <p className="text-[13.5px] text-muted mt-0.5">
              Create member accounts, manage subscription tiers, and track accurate per-member reading percentages.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium border ${
                backendOnline
                  ? "bg-active-tab border-teal-ink/40 text-teal-ink"
                  : "bg-panel border-line text-muted"
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              {backendOnline ? `API Connected (${getBackendUrl()})` : "Backend Offline"}
            </span>
            <button
              onClick={loadWorkspace}
              className="p-2 rounded-[10px] bg-panel border border-line text-muted hover:text-ink hover:border-gold/50 transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            {currentUser && (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-panel border border-line text-[12.5px] text-muted hover:text-ink transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            )}
          </div>
        </header>

        {/* Backend Offline Notice */}
        {backendOnline === false && (
          <div className="p-5 rounded-[16px] bg-panel border border-gold/40 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-gold-ink shrink-0 mt-0.5" />
              <div>
                <div className="text-[14.5px] font-semibold text-ink">
                  FastAPI Backend is not reachable at {getBackendUrl()}
                </div>
                <p className="text-[13px] text-muted mt-0.5">
                  Start PostgreSQL and run{" "}
                  <code className="px-1.5 py-0.5 rounded bg-canvas border border-line text-[12px]">
                    uvicorn app.main:app --port 8000
                  </code>{" "}
                  in <code className="px-1.5 py-0.5 rounded bg-canvas border border-line text-[12px]">backend/</code>, or update the Backend URL in Settings.
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate("settings")}
              className="px-4 py-2 rounded-[10px] bg-canvas border border-line text-[13px] font-medium text-ink hover:border-gold/60"
            >
              Open Backend Settings
            </button>
          </div>
        )}

        {/* Sign In Card */}
        {backendOnline && !currentUser && (
          <form
            onSubmit={handleLogin}
            className="max-w-md p-6 rounded-[18px] bg-panel border border-line space-y-4"
          >
            <div>
              <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
                AUTHENTICATION
              </div>
              <h2 className="font-serif font-semibold text-[23px] text-ink mt-0.5">
                Sign in to ReadingLife API
              </h2>
              <p className="text-[12.5px] text-muted mt-1">
                Use the administrator account configured in <code>backend/.env</code> (<code>DEFAULT_ADMIN_*</code>).
              </p>
            </div>

            {authError && (
              <div className="px-3 py-2 rounded-[10px] bg-red-500/10 border border-red-500/40 text-[12.5px] text-red-300">
                {authError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] text-muted mb-1">Email or Username</label>
                <input
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink focus:outline-none focus:border-gold"
                  required
                />
              </div>
              <div>
                <label className="block text-[12px] text-muted mb-1">Password</label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink focus:outline-none focus:border-gold"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-[10px] bg-gold text-[#14202b] font-semibold text-[13px] hover:opacity-95 transition-opacity"
            >
              Sign in &amp; Connect
            </button>
          </form>
        )}

        {/* Authenticated Dashboard */}
        {backendOnline && currentUser && (
          <>
            {/* KPI Strip */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-[14px] bg-panel border border-line">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-muted">Total Members</div>
                  <div className="font-serif text-[28px] font-semibold text-ink mt-1">
                    {stats.total_members}
                  </div>
                  <div className="text-[12px] text-teal-ink mt-0.5">
                    {stats.active_memberships} active memberships
                  </div>
                </div>
                <div className="p-4 rounded-[14px] bg-panel border border-line">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-muted">Catalog Books</div>
                  <div className="font-serif text-[28px] font-semibold text-ink mt-1">
                    {stats.total_books}
                  </div>
                  <div className="text-[12px] text-muted mt-0.5">
                    {stats.scanned_books} digitized physical scans
                  </div>
                </div>
                <div className="p-4 rounded-[14px] bg-panel border border-line">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-muted">
                    Avg. Completion
                  </div>
                  <div className="font-serif text-[28px] font-semibold text-gold-ink mt-1">
                    {stats.average_completion_percentage.toFixed(2)}%
                  </div>
                  <div className="text-[12px] text-muted mt-0.5">
                    {stats.completed_books_count} books finished
                  </div>
                </div>
                <div className="p-4 rounded-[14px] bg-panel border border-line">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-muted">Reading Time</div>
                  <div className="font-serif text-[28px] font-semibold text-ink mt-1">
                    {Math.round(stats.total_reading_seconds / 60)} min
                  </div>
                  <div className="text-[12px] text-muted mt-0.5">Logged across members</div>
                </div>
              </div>
            )}

            {/* Members + Progress Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Members List & Create */}
              <section className="lg:col-span-7 p-5 rounded-[18px] bg-panel border border-line space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-gold-ink" />
                    <h2 className="font-serif font-semibold text-[22px] text-ink">
                      Member Accounts ({members.length})
                    </h2>
                  </div>

                  {isStaff && (
                    <button
                      onClick={() => setShowAddForm((s) => !s)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-gold text-[#14202b] text-[12.5px] font-semibold"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {showAddForm ? "Close" : "Add Member"}
                    </button>
                  )}
                </div>

                {/* Search */}
                {isStaff && (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && loadWorkspace()}
                        placeholder="Search by name, email, or username…"
                        className="w-full pl-9 pr-3 py-2 rounded-[10px] bg-canvas border border-line text-[13px] text-ink focus:outline-none focus:border-gold"
                      />
                    </div>
                    <button
                      onClick={loadWorkspace}
                      className="px-3.5 py-2 rounded-[10px] bg-canvas border border-line text-[12.5px] text-muted hover:text-ink"
                    >
                      Filter
                    </button>
                  </div>
                )}

                {/* Add Member Form */}
                {showAddForm && isStaff && (
                  <form
                    onSubmit={handleCreateMember}
                    className="p-4 rounded-[14px] bg-canvas border border-gold/40 grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <input
                      placeholder="Full name"
                      value={newFullName}
                      onChange={(e) => setNewFullName(e.target.value)}
                      className="px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                      required
                    />
                    <input
                      placeholder="Username"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className="px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                      required
                    />
                    <input
                      type="email"
                      placeholder="Email address"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                      required
                    />
                    <input
                      type="password"
                      placeholder="Account password (min 6 chars)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                      required
                      minLength={6}
                    />
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as "member" | "librarian" | "admin")}
                      className="px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                    >
                      <option value="member">Role: Member</option>
                      <option value="librarian">Role: Librarian</option>
                      <option value="admin">Role: Admin</option>
                    </select>
                    <select
                      value={newPlanSlug}
                      onChange={(e) => setNewPlanSlug(e.target.value)}
                      className="px-3 py-2 rounded-[9px] bg-panel border border-line text-[13px] text-ink"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.slug}>
                          Plan: {p.name}
                        </option>
                      ))}
                    </select>
                    <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddForm(false)}
                        className="px-3.5 py-1.5 rounded-[9px] border border-line text-[12.5px] text-muted"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-[9px] bg-gold text-[#14202b] text-[12.5px] font-semibold"
                      >
                        Create Account
                      </button>
                    </div>
                  </form>
                )}

                {/* Member Rows */}
                <div className="space-y-2.5">
                  {members.map((m) => {
                    const active = m.id === selectedMemberId;
                    const mem = m.active_membership;
                    return (
                      <div
                        key={m.id}
                        onClick={() => setSelectedMemberId(m.id)}
                        className={`p-3.5 rounded-[14px] border cursor-pointer transition-all ${
                          active
                            ? "bg-active-tab border-gold/70"
                            : "bg-canvas border-line/80 hover:border-gold/40"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[14.5px] font-semibold text-ink">
                                {m.full_name}
                              </span>
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-panel border border-line text-muted uppercase">
                                {m.role}
                              </span>
                            </div>
                            <div className="text-[12px] text-muted mt-0.5">
                              @{m.username} · {m.email}
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-[13px] font-semibold text-gold-ink">
                              {m.average_progress_percentage.toFixed(2)}% avg
                            </div>
                            <div className="text-[11px] text-faint">
                              {m.books_completed} completed · {m.books_started} started
                            </div>
                          </div>
                        </div>

                        {/* Membership Controls */}
                        <div className="mt-3 pt-2.5 border-t border-line/50 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[12px]">
                            <Crown className="w-3.5 h-3.5 text-gold-ink" />
                            <span className="font-medium text-ink">
                              {mem?.plan_name || "No plan"}
                            </span>
                            {mem && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium ${
                                  mem.status === "active"
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : mem.status === "paused"
                                      ? "bg-amber-500/15 text-amber-300"
                                      : "bg-red-500/15 text-red-300"
                                }`}
                              >
                                {mem.status}
                              </span>
                            )}
                          </div>

                          {isStaff && (
                            <div
                              className="flex items-center gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <select
                                value={mem?.plan_slug || "free"}
                                onChange={(e) => handleAssignPlan(m.id, e.target.value)}
                                className="px-2 py-1 rounded-[8px] bg-panel border border-line text-[11.5px] text-ink"
                              >
                                {plans.map((p) => (
                                  <option key={p.id} value={p.slug}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                              {mem && (
                                <>
                                  <button
                                    onClick={() => handleTogglePause(m)}
                                    className="p-1.5 rounded-[8px] bg-panel border border-line text-muted hover:text-ink"
                                    title={mem.status === "paused" ? "Resume" : "Pause"}
                                  >
                                    {mem.status === "paused" ? (
                                      <Play className="w-3.5 h-3.5" />
                                    ) : (
                                      <Pause className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    onClick={() => handleRenew(m)}
                                    className="px-2 py-1 rounded-[8px] bg-panel border border-line text-[11px] text-teal-ink hover:border-teal-ink/60"
                                  >
                                    Renew
                                  </button>
                                </>
                              )}
                              {m.id !== currentUser.id && (
                                <button
                                  onClick={() => handleRemoveMember(m)}
                                  className="p-1.5 rounded-[8px] bg-panel border border-line text-red-400 hover:border-red-400/60"
                                  title="Remove member"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Right: Accurate Per-Member Reading Progress */}
              <section className="lg:col-span-5 p-5 rounded-[18px] bg-panel border border-line space-y-4">
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
                    ACCURATE PROGRESS
                  </div>
                  <h2 className="font-serif font-semibold text-[22px] text-ink mt-0.5">
                    {selectedMember ? `${selectedMember.full_name}'s Reading` : "Select a member"}
                  </h2>
                </div>

                {/* Quick Page Progress Logger */}
                {selectedMember && books.length > 0 && (
                  <form
                    onSubmit={handleLogProgress}
                    className="p-3.5 rounded-[12px] bg-canvas border border-line space-y-2.5"
                  >
                    <div className="text-[12px] font-medium text-muted">
                      Record reading page (updates exact percentage):
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={logBookId}
                        onChange={(e) => setLogBookId(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-[8px] bg-panel border border-line text-[12.5px] text-ink"
                      >
                        {books.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.title} ({b.total_pages} pp)
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={logPage}
                        onChange={(e) => setLogPage(Number(e.target.value))}
                        className="w-20 px-2.5 py-1.5 rounded-[8px] bg-panel border border-line text-[12.5px] text-ink"
                        placeholder="Page"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-[8px] bg-gold text-[#14202b] text-[12px] font-semibold"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                )}

                {memberProgress.length === 0 ? (
                  <div className="p-6 rounded-[14px] bg-canvas border border-dashed border-line text-center text-[13px] text-muted">
                    <BookOpen className="w-5 h-5 mx-auto mb-2 text-faint" />
                    No reading progress recorded yet for this member.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {memberProgress.map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-[12px] bg-canvas border border-line/80 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[13.5px] font-semibold text-ink">
                              {p.book_title || "Untitled Book"}
                            </div>
                            <div className="text-[11.5px] text-muted">
                              Page {p.current_page} of {p.total_pages} · {p.visited_pages_count} unique pages
                            </div>
                          </div>
                          <span className="text-[14px] font-semibold text-gold-ink tabular-nums">
                            {p.percentage.toFixed(2)}%
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-panel overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gold transition-all"
                            style={{ width: `${Math.min(100, p.percentage)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-faint">
                          <span className="inline-flex items-center gap-1 capitalize">
                            {p.status === "completed" && (
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            )}
                            {p.status.replace("_", " ")} ({p.calculation_mode})
                          </span>
                          <span>{Math.round(p.total_reading_seconds / 60)} min read</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Membership Plans Catalog */}
            <section className="p-5 rounded-[18px] bg-panel border border-line space-y-4">
              <div>
                <div className="text-[10.5px] font-semibold tracking-[0.2em] text-gold-ink uppercase">
                  MEMBERSHIP TIERS
                </div>
                <h2 className="font-serif font-semibold text-[22px] text-ink">
                  Available Membership Plans
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    className="p-4 rounded-[14px] bg-canvas border border-line/80 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-semibold text-[18px] text-ink">
                          {plan.name}
                        </span>
                        <span className="text-[12.5px] font-semibold text-gold-ink">
                          {plan.price_cents === 0
                            ? "Free"
                            : `$${(plan.price_cents / 100).toFixed(2)}`}
                        </span>
                      </div>
                      <p className="text-[12px] text-muted mt-1">{plan.description}</p>
                    </div>
                    <div className="text-[11.5px] text-faint space-y-1 pt-2 border-t border-line/50">
                      <div>Max books: {plan.max_books.toLocaleString()}</div>
                      <div>AI scan credits: {plan.ai_credits_per_month}/mo</div>
                      <div>Term: {plan.duration_days} days</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
