import type { Metadata, Viewport } from "next";
import { Google_Sans, Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { UsageProvider } from "./components/UsageProvider";
import InlineScript from "./components/InlineScript";
import VisitorCounter from "./components/VisitorCounter";
import { SIGN_IN_STYLE } from "./lib/signInStyle";
import { SITE_URL } from "./lib/site";
import { THEME_SCRIPT } from "./lib/themeScript";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const googleSans = Google_Sans({ subsets: ["latin"], variable: "--font-google-sans", adjustFontFallback: false });

const DESCRIPTION =
  "Tools for PDFs, pictures, video, sound and documents that run in your browser. Your files are not uploaded.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // "./" is the address of the page itself.
  alternates: { canonical: "./" },
  title: { default: "ManhaTools. All your tools. One platform.", template: "%s | ManhaTools" },
  description: DESCRIPTION,
  applicationName: "ManhaTools",
  openGraph: { siteName: "ManhaTools", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafb" },
    { media: "(prefers-color-scheme: dark)", color: "#12121f" },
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
        <html lang="en" className={`${inter.variable} ${googleSans.variable}`} suppressHydrationWarning>
          <body className={`${inter.className} bg-page text-base leading-normal text-ink`} suppressHydrationWarning>
            <InlineScript html={THEME_SCRIPT} />
            <main>{children}</main>
            <VisitorCounter />
          </body>
        </html>
      </UsageProvider>
    </ClerkProvider>
  );
}
