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
import { ALL_TOOLS } from "./lib/tools";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const googleSans = Google_Sans({ subsets: ["latin"], variable: "--font-google-sans", adjustFontFallback: false });

const DESCRIPTION =
  `${ALL_TOOLS.length} free tools to merge, compress, convert, edit and sign PDFs, pictures, video and sound. They run in your browser, so your files are not uploaded.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // "./" is the address of the page itself.
  alternates: { canonical: "./" },
  title: { default: "ManhaTools: Free PDF, Image and Video Tools, No Upload", template: "%s | ManhaTools" },
  description: DESCRIPTION,
  applicationName: "ManhaTools",
  openGraph: { siteName: "ManhaTools", type: "website", url: "./" },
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
