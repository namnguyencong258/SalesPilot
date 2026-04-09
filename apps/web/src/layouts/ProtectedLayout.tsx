import { useMutation, useQuery } from "@tanstack/react-query";
import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { fetchMe, logoutRequest } from "../features/auth/auth.api";

export function ProtectedLayout() {
  const navigate = useNavigate();
  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchMe,
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => navigate("/login"),
  });

  if (meQuery.isLoading) {
    return <div className="p-6">Loading user profile...</div>;
  }

  if (meQuery.isError || !meQuery.data) {
    return <Navigate to="/login" />;
  }

  const navItems = [
    { to: "/", label: "Dashboard" },
    { to: "/leads", label: "Leads" },
    { to: "/contacts", label: "Contacts" },
    { to: "/deals", label: "Deals" },
    { to: "/audit-logs", label: "Audit Logs" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
              Sales Operations Platform
            </p>
            <h1 className="text-xl font-semibold text-slate-900">SalesPilot CRM</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 sm:block">
              <span className="font-medium">{meQuery.data.fullName}</span>
              <span className="mx-2 text-slate-400">•</span>
              <span className="capitalize">{meQuery.data.role}</span>
            </div>
            <button
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              onClick={() => logoutMutation.mutate()}
              type="button"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-7xl gap-5 px-6 py-6 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  `block rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
                end={item.to === "/"}
                key={item.to}
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <section className="space-y-4">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
