import type { Metadata, Viewport } from "next";
import { MuseoModerno, Outfit } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { UsageProvider } from "./components/UsageProvider";
import InlineScript from "./components/InlineScript";
import { SIGN_IN_STYLE } from "./lib/signInStyle";
import { THEME_SCRIPT } from "./lib/themeScript";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const museo = MuseoModerno({ subsets: ["latin"], weight: "700", variable: "--font-museo" });

const DESCRIPTION =
  "Merge, split, compress, convert and edit PDFs in your browser. Your documents are not uploaded.";

export const metadata: Metadata = {
  title: { default: "ManhaTools. All your tools. One platform.", template: "%s | ManhaTools" },
  description: DESCRIPTION,
  applicationName: "ManhaTools",
  openGraph: { siteName: "ManhaTools", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#210a1d" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider appearance={SIGN_IN_STYLE}>
      <UsageProvider>
        <html lang="en" className={`${outfit.variable} ${museo.variable}`} suppressHydrationWarning>
          <body className={`${outfit.className} bg-page text-base leading-[1.45] text-ink`} suppressHydrationWarning>
            <InlineScript html={THEME_SCRIPT} />
            <main>{children}</main>
          </body>
        </html>
      </UsageProvider>
    </ClerkProvider>
  );
}
