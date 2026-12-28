"use client";

import { Analytics } from "@vercel/analytics/next";

/** Counts page views without cookies. Leaves out everything after "?", which can hold sign-in details. */
export default function VisitorCounter() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />;
}
