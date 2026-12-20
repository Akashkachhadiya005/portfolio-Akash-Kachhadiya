import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import { Providers } from "@/components/Providers";
import { JsonLd } from "@/components/JsonLd";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HomeFab } from "@/components/ui/HomeFab";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Akash Kachhadiya — AI/ML Engineer & 3x AWS Certified Cloud Engineer",
    template: "%s | Akash Kachhadiya",
  },
  icons: {
    icon: "/images/ak-logo-icon.png",
    shortcut: "/images/ak-logo-icon.png",
    apple: "/images/ak-logo-icon.png",
  },
  description:
    "Akash Kachhadiya is an AI/ML Engineer at Calyza Tech (Ahmedabad, India) with 3 AWS certifications (ML Engineer Associate, Solutions Architect Associate, AI Practitioner). Building intelligent cloud-native ML and Generative AI systems with Python & AWS.",
  keywords: [
    "Akash Kachhadiya",
    "Akash Kachhadiya AI Engineer",
    "Akash Kachhadiya ML Engineer",
    "AI ML Engineer Ahmedabad",
    "AWS Certified Machine Learning Engineer India",
    "Generative AI Engineer",
    "Data Scientist Python AWS",
    "Calyza Tech AI Engineer",
  ],
  authors: [{ name: "Akash Kachhadiya", url: siteUrl }],
  creator: "Akash Kachhadiya",
  category: "technology",
  metadataBase: new URL(siteUrl),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Akash Kachhadiya — AI/ML Engineer & 3x AWS Certified",
    description:
      "AI/ML Engineer at Calyza Tech with 3 AWS certifications. Specializing in Machine Learning, Generative AI, Cloud Architecture, and Data Science.",
    url: siteUrl,
    siteName: "Akash Kachhadiya",
    locale: "en_US",
    type: "profile",
    images: [
      {
        url: "/images/akash.jpg",
        width: 1200,
        height: 1600,
        alt: "Akash Kachhadiya — AI/ML Engineer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Akash Kachhadiya — AI/ML Engineer & 3x AWS Certified",
    description:
      "AI/ML Engineer building intelligent cloud-native solutions with Python, AWS & Generative AI.",
    images: ["/images/akash.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* EVERY VISIT STARTS ON THE DEVICE THEME.
         *
         * next-themes persists the last choice in localStorage and restores it on
         * load, so a visitor who once picked light stayed on light forever, even
         * after their phone switched to dark. Clearing the key here — before the
         * next-themes bootstrap script reads it — makes `defaultTheme="system"`
         * take effect on every load, while still letting the visitor override it
         * for the rest of the session. This must be inline and in <head> so it
         * runs first; anything in an effect would be too late. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{localStorage.removeItem('theme')}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <JsonLd />
        <Providers>
          <Navbar />
          <main className="flex-1 pt-16">{children}</main>
          <Footer />
          <HomeFab />
        </Providers>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
