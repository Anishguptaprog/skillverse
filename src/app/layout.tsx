import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/platform/Header";
import { Footer } from "@/components/platform/Footer";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — Learn Real-World Engineering Through Play`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    type: "website",
    siteName: siteConfig.name,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-[#090d16] font-sans text-slate-100 antialiased">
        <Header />
        <main className="bg-grid-pattern flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
