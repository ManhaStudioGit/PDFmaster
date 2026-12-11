import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import Header from "./components/Header"; // We will create this next
import Footer from "./Footer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "PDFMaster - Free Online PDF Tools",
    template: "%s | PDFMaster",
  },
  description:
    "Merge, Split, Compress, and Convert PDFs 100% privately in your browser. No uploads, no servers, completely free.",
  keywords: [
    "PDF", "Merge PDF", "Split PDF", "Compress PDF",
    "PDF to JPG", "Free PDF Tools", "Private PDF Editor",
  ],
  openGraph: {
    title: "PDFMaster - Free Online PDF Tools",
    description: "The fastest, most private way to edit PDFs in your browser.",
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
      <html lang="en">
        <body 
          className={`${inter.className} bg-slate-50 text-slate-900 min-h-screen flex flex-col`} 
          suppressHydrationWarning
        >
          <Header />
          <main className="flex-grow">
            {children}
          </main>
          <Footer />
        </body>
      </html>
    </ClerkProvider>
  );
}