import { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { StorefrontPage } from "./pages/StorefrontPage";

const AdminDashboardPage = lazy(() =>
  import("./pages/admin/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

const EASE_QUINT: [number, number, number, number] = [0.22, 1, 0.36, 1];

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

  const inAdmin = isAdminPath(pathname);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {inAdmin ? (
          <motion.div
            key="admin"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: EASE_QUINT }}
          >
            <Suspense
              fallback={
                <div className="flex min-h-dvh items-center justify-center text-sm text-muted">
                  Carregando painel...
                </div>
              }
            >
              <AdminDashboardPage onBackToStore={() => navigate("/")} />
            </Suspense>
          </motion.div>
        ) : (
          <motion.div
            key="storefront"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_QUINT }}
          >
            <StorefrontPage onNavigateAdmin={() => navigate("/admin")} />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
