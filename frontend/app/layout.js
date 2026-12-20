import Script from "next/script";
import { StoreProvider } from "@/store";

import "./globals.css";

const SITE_NAME = "introduce";
const TITLE = "introduce | AI Motion Graphics and Commercials from Any URL";
const DESCRIPTION =
  "Paste a website or describe an idea. introduce makes on-brand motion graphics videos and live-action commercials, with music and voiceover.";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Joey Zhu" }],
  creator: "Joey Zhu",
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, address: false, email: false },
  icons: { icon: "/logo.png" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@zzjoey_",
    creator: "@zzjoey_",
    title: TITLE,
    description: DESCRIPTION,
    images: { url: "/og-image.jpg", alt: TITLE },
  },
  other: {
    google: "notranslate",
    googlebot: "index, follow, max-video-preview:-1, max-image-preview:large, max-snippet:-1",
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-title": SITE_NAME,
    "apple-mobile-web-app-status-bar-style": "default",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F5F3" },
    { media: "(prefers-color-scheme: dark)", color: "#151412" },
  ],
};

/* Applies the saved theme (or the OS preference) before the page paints, so there is no flash. */
const THEME_BOOT = `(function(){try{var t=localStorage.getItem("motionflare-theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;var e=document.documentElement;d?e.classList.add("dark"):e.classList.remove("dark");e.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" dir="ltr" translate="no" className="notranslate" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {/* Runs from the initial HTML before anything paints, so the saved theme never flashes */}
        <Script id="theme-boot" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
