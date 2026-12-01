"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as api from "./api";
import type { Period, UserContext } from "./domain";

type Session = {
  user: UserContext;
  periods: Period[];
  period: Period | null;
  setPeriodId: (id: string) => void;
  departments: api.Department[];
  deptName: (id: string) => string;
  names: Record<string, string>;
  refreshUser: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);
const PERIOD_KEY = "hc.web.period";

export type SessionLoad = { status: "loading" } | { status: "error"; error: unknown } | { status: "no-org" } | { status: "ready"; session: Session };

export function useSessionLoader(): SessionLoad {
  const [user, setUser] = useState<UserContext | null | undefined>(undefined);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [departments, setDepartments] = useState<api.Department[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [periodId, setPeriodIdState] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  const refreshUser = useCallback(async () => { setUser(await api.myContext()); }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [u, ps, ds, ms] = await Promise.all([api.myContext(), api.periods(), api.departments(), api.memberships().catch(() => [])]);
        const nm = await api.displayNames(ms.map((m) => m.user_id)).catch(() => ({}));
        if (!alive) return;
        setUser(u); setPeriods(ps); setDepartments(ds); setNames(nm);
        let saved: string | null = null;
        try { saved = localStorage.getItem(PERIOD_KEY); } catch { /* storage blocked */ }
        const open = ps.find((p) => p.state === "open") ?? ps[0];
        setPeriodIdState(ps.some((p) => p.id === saved) ? saved : open?.id ?? null);
      } catch (e) { if (alive) setError(e); }
    })();
    return () => { alive = false; };
  }, []);

  const setPeriodId = useCallback((id: string) => {
    setPeriodIdState(id);
    try { localStorage.setItem(PERIOD_KEY, id); } catch { /* ignore */ }
  }, []);

  const deptName = useCallback((id: string) => departments.find((d) => d.id === id)?.name_ar ?? "—", [departments]);
  const session = useMemo<Session | null>(() => user ? {
    user, periods, period: periods.find((p) => p.id === periodId) ?? null, setPeriodId, departments, deptName, names, refreshUser,
  } : null, [user, periods, periodId, setPeriodId, departments, deptName, names, refreshUser]);

  if (error) return { status: "error", error };
  if (user === undefined) return { status: "loading" };
  if (user === null || !session) return { status: "no-org" };
  return { status: "ready", session };
}

export function SessionProvider({ value, children }: { value: Session; children: ReactNode }) {
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const s = useContext(SessionContext);
  if (!s) throw new Error("SessionProvider missing");
  return s;
}
