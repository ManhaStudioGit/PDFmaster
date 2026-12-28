"use client";

import { createContext, useContext } from "react";

const Guide = createContext<React.ReactNode>(null);

/** Holds the guide of a tool. It is written on the server, so its words don't have to be in the code of every tool. */
export function GuideProvider({ guide, children }: { guide: React.ReactNode; children: React.ReactNode }) {
  return <Guide.Provider value={guide}>{children}</Guide.Provider>;
}

export const GuideSlot = () => useContext(Guide);
