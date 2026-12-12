import { useEffect, useState } from "react";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { StorefrontPage } from "./pages/StorefrontPage";

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = (to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, "", to);
      setPathname(to);
      window.scrollTo({ top: 0 });
    }
  };

  if (isAdminPath(pathname)) {
    return <AdminDashboardPage onBackToStore={() => navigate("/")} />;
  }

  return <StorefrontPage onNavigateAdmin={() => navigate("/admin")} />;
}
