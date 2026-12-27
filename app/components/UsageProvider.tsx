"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { useUser } from "@clerk/nextjs";

const ANON_LIMIT = 25;
export const AUTH_LIMIT = 50;

type UsageCtx = {
  /** Whose counts these are, in this browser. */
  owner: string;
  used: number;
  limit: number;
  remaining: number;
  isSignedIn: boolean;
  gateOpen: boolean;
  enforce: (count: number) => boolean;
  consume: (count: number) => void;
  openGate: () => void;
  closeGate: () => void;
};

const Ctx = createContext<UsageCtx | null>(null);

export function UsageProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const isSignedIn = !!user;
  const limit = isSignedIn ? AUTH_LIMIT : ANON_LIMIT;

  const [used, setUsed] = useState(0);
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    const storageKey = isSignedIn ? `pdfmaster_usage_${user.id}` : "pdfmaster_usage_anon";
    const stored = parseInt(localStorage.getItem(storageKey) || "0", 10) || 0;
    setUsed(stored);
  }, [isSignedIn, user?.id]);

  const remaining = Math.max(0, limit - used);

  const enforce = useCallback(
    (count: number) => {
      if (used + count <= limit) return true;
      setGateOpen(true);
      return false;
    },
    [used, limit]
  );

  const consume = useCallback(
    (count: number) => {
      const newUsed = used + count;
      setUsed(newUsed);
      const storageKey = isSignedIn ? `pdfmaster_usage_${user.id}` : "pdfmaster_usage_anon";
      localStorage.setItem(storageKey, String(newUsed));
    },
    [used, isSignedIn, user?.id]
  );

  return (
    <Ctx.Provider
      value={{
        owner: user?.id ?? "guest",
        used, limit, remaining, isSignedIn, gateOpen,
        enforce, consume,
        openGate: () => setGateOpen(true),
        closeGate: () => setGateOpen(false),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useUsage() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useUsage must be used inside <UsageProvider>");
  return ctx;
}