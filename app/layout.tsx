import type { Metadata } from "next";
import { Inter, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import Header from "./components/Header";
import Footer from "./Footer";
import { UsageProvider } from "./components/UsageProvider";
import InlineScript from "./components/InlineScript";
import SiteOnly from "./components/SiteOnly";
import { THEME_SCRIPT } from "./lib/themeScript";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

export const metadata: Metadata = {
  title: {
    default: "PDFMaster - Free Online PDF Tools",
    template: "%s | PDFMaster",
  },
  description:
    "Merge, split, compress, convert and edit PDFs in your browser. Your documents are not uploaded.",
  keywords: [
    "PDF", "Merge PDF", "Split PDF", "Compress PDF",
    "PDF to JPG", "Free PDF Tools", "Private PDF Editor",
  ],
  openGraph: {
    title: "PDFMaster - Free Online PDF Tools",
    description: "PDF tools that work in your browser. Your documents are not uploaded.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <UsageProvider>
        <html lang="en" className={`${inter.variable} ${schibsted.variable}`} suppressHydrationWarning>
          <body 
            className={`${inter.className} bg-gray-50 text-slate-900 min-h-screen flex flex-col`} 
            suppressHydrationWarning
          >
            <InlineScript html={THEME_SCRIPT} />
            <SiteOnly>
              <Header />
            </SiteOnly>
            <main className="flex-grow w-full">
              {children}
            </main>
            <SiteOnly>
              <Footer />
            </SiteOnly>
          </body>
        </html>
      </UsageProvider>
    </ClerkProvider>
  );
}
