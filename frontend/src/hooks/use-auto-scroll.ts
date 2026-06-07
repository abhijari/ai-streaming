"use client";

import { useCallback, useEffect, useRef } from "react";

export function useAutoScroll<T extends HTMLElement>(deps: unknown[]) {
  const ref = useRef<T>(null);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    scrollToBottom(deps.length === 0 ? "auto" : "smooth");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scroll when deps change
  }, deps);

  return { ref, scrollToBottom };
}
