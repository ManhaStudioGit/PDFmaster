import { useSyncExternalStore } from "react";
import { addUse, dayKey, type Activity } from "./activity.ts";
import { readStored, useStored, writeStored } from "./useStored";

const NONE: Activity = {};
const OFF_KEY = "manhatools_counts_off";
const keyOf = (owner: string) => `manhatools_activity_${owner}`;

/** Counts one saved file, only in this browser. */
export function countUse(owner: string, tool: string) {
  if (readStored(OFF_KEY, false)) return;
  writeStored(keyOf(owner), addUse(readStored(keyOf(owner), NONE), dayKey(new Date()), tool));
}

const never = () => () => {};
/** The day today. Empty until the page runs in the browser. */
const useToday = () => useSyncExternalStore(never, () => dayKey(new Date()), () => "");

/** The counts of one person in this browser. Null while they are not known yet. */
export function useActivity(owner: string) {
  const activity = useStored(keyOf(owner), NONE);
  const today = useToday();
  return activity && today ? { activity, today } : null;
}

export function useCounting(owner: string) {
  return {
    counting: !useStored(OFF_KEY, false),
    setCounting: (on: boolean) => writeStored(OFF_KEY, on ? null : true),
    forget: () => writeStored(keyOf(owner), null),
  };
}
