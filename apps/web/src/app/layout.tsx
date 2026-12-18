import { InterfereProvider } from "@interfere/next/provider";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { inter, libreBaskerville, paperMono } from "./fonts";
import "@/styles/globals.css";
import { cn } from "@/lib/utils";

const domain = "https://github.com/1xcoder-1/on_page";
const siteName = "Onpage";
const siteDescription =
  "An inline MDX editor for Next.js. Press Alt+E, click any block on the page and edit it. It only runs while you write.";
const twitterHandle = "@1xcoder";
const SITE_OG_IMAGE = "/og.png";

const THEME = `try {
  const saved = localStorage.getItem("onpage.theme");
  const dark = saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
} catch {}`;

export const viewport = {
  initialScale: 1,
  themeColor: [
    { color: "#f4f4f5", media: "(prefers-color-scheme: light)" },
    { color: "#09090b", media: "(prefers-color-scheme: dark)" },
  ],
  width: "device-width",
};

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  description: siteDescription,
  metadataBase: new URL(domain),
  openGraph: {
    description: siteDescription,
    images: [
      {
        alt: siteName,
        height: 630,
        type: "image/png",
        url: SITE_OG_IMAGE,
        width: 1200,
      },
    ],
    locale: "en_US",
    siteName,
    title: "Onpage · Edit your MDX on the page",
    type: "website",
    url: domain,
  },
  robots: {
    follow: true,
    index: true,
  },
  title: "Onpage · Edit your MDX on the page",
  twitter: {
    card: "summary_large_image",
    creator: twitterHandle,
    description: siteDescription,
    images: [
      {
        alt: siteName,
        url: SITE_OG_IMAGE,
      },
    ],
    site: twitterHandle,
    title: siteName,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html className={inter.variable} lang="en" suppressHydrationWarning>
      <head>
        <script>{THEME}</script>
      </head>
      <body
        className={cn(
          libreBaskerville.variable,
          paperMono.variable,
          "sheet-body"
        )}
      >
        <div className="page-frame">
          <div className="page-column">
            <InterfereProvider>{children}</InterfereProvider>
          </div>
        </div>
        <Analytics />
      </body>
    </html>
  );
}
