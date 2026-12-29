import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { site } from "@/data/site";

const title = `${site.name} | Backend / Full-Stack Developer`;
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
const siteUrl = vercelHost ? `https://${vercelHost}` : site.url;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description: site.description,
  openGraph: { title, description: site.description, type: "website", url: siteUrl, siteName: site.name },
  twitter: { card: "summary", title, description: site.description },
};
export const viewport: Viewport = { themeColor: "#F3EEE3", width: "device-width", initialScale: 1 };

// Apply theme and animation preferences before first paint.
const bootScript = `(function(){var d=document.documentElement;try{d.dataset.theme=localStorage.getItem('little-builder-theme')==='dark'?'dark':'light'}catch(e){d.dataset.theme='light'}try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('reduced-motion');else d.classList.add('js-anim')}catch(e){d.classList.add('reduced-motion')}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <noscript>
          <style>{`[data-intro-root]{display:none!important}`}</style>
        </noscript>
      </head>
      <body className="min-h-svh overflow-x-clip">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
