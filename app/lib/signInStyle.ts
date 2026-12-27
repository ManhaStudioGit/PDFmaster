import type { ClerkProvider } from "@clerk/nextjs";
import type { ComponentProps } from "react";

// Clerk draws these edges too faintly to find the field. The doubled `&` outranks its own rule.
const edge = { "&&[data-variant]": { border: "1px solid var(--ui-control)" } };

/** Gives the sign-in and account windows the colors of the site, in light and dark. */
export const SIGN_IN_STYLE: ComponentProps<typeof ClerkProvider>["appearance"] = {
  variables: {
    colorPrimary: "var(--ui-brand)",
    colorPrimaryForeground: "var(--ui-on-brand)",
    colorBackground: "var(--ui-surface)",
    colorForeground: "var(--ui-ink)",
    colorMuted: "var(--ui-page)",
    colorMutedForeground: "var(--ui-muted)",
    colorNeutral: "var(--ui-ink)",
    colorInput: "var(--ui-surface)",
    colorInputForeground: "var(--ui-ink)",
    colorBorder: "var(--ui-control)",
    colorRing: "var(--ui-brand)",
    colorDanger: "var(--ui-danger)",
    colorSuccess: "var(--ui-success)",
    colorWarning: "var(--ui-warning)",
    colorModalBackdrop: "rgb(6 20 22 / 0.55)",
    borderRadius: "10px",
  },
  elements: {
    formFieldInput: edge,
    socialButtonsBlockButton: edge,
  },
};
