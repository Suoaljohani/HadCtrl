"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type AsyncState<T> =
  | { status: "loading"; data?: T; error?: undefined }
  | { status: "ready"; data: T; error?: undefined }
  | { status: "error"; data?: T; error: unknown };

/** Loads data for the given key; only the latest request may update state (request identity). */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });
  const seq = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);
  const reload = useCallback(async () => {
    const id = ++seq.current;
    setState((s) => ({ status: "loading", data: s.data }));
    try {
      const data = await run();
      if (id === seq.current) setState({ status: "ready", data });
    } catch (error) {
      if (id === seq.current) setState((s) => ({ status: "error", error, data: s.data }));
    }
  }, [run]);
  useEffect(() => { void reload(); }, [reload]);
  return { ...state, reload };
}
