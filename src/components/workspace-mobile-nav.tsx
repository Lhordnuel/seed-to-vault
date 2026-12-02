import { Link, useRouterState } from "@tanstack/react-router";
import { Mail, Search, UsersRound } from "lucide-react";
import logo from "@/assets/logo.png";

const links = [
  { to: "/", label: "Scout", icon: Search },
  { to: "/contacts", label: "Contacts", icon: UsersRound },
  { to: "/drafts", label: "Drafts", icon: Mail },
] as const;

export function WorkspaceMobileNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-3 pt-[env(safe-area-inset-top)] shadow-sm backdrop-blur-xl md:hidden">
      <div className="flex h-12 items-center gap-2">
        <img src={logo} alt="" width={24} height={24} className="rounded-md" />
        <span className="truncate text-sm font-semibold text-slate-900">Recruiter Scout</span>
      </div>
      <nav className="grid grid-cols-3 gap-1 pb-2" aria-label="Workspace">
        {links.map(({ to, label, icon: Icon }) => {
          const active =
            pathname === to || (to === "/" && pathname !== "/contacts" && pathname !== "/drafts");
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-violet-50 text-violet-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
