import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const SITE = "https://pickyourbrain.aifanatic.pro";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Pick Your Brain",
      url: SITE,
      description:
        "Free, no-login live Q&A for team meetings and AMAs.",
    },
    {
      "@type": "SoftwareApplication",
      name: "Pick Your Brain",
      applicationCategory: "WebApplication",
      operatingSystem: "Web",
      url: SITE,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description:
        "Free, no-login live Q&A for team meetings and AMAs. Scan, ask, react. Questions land live on the big screen.",
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Pick Your Brain: Live Q&A for Team Meetings",
  description:
    "Free, fun, no-login Q&A for team meetings and AMAs. Scan a code, ask a question, upvote and react. Your questions land live on the big screen.",
  applicationName: "Pick Your Brain",
  alternates: { canonical: SITE },
  openGraph: {
    title: "Pick Your Brain: Live Q&A for Team Meetings",
    description:
      "Free, fun, no-login Q&A for team meetings and AMAs. Scan, ask, react, see it on the big screen.",
    type: "website",
    url: SITE,
  },
};

export const viewport: Viewport = {
  themeColor: "#1e1b4b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="min-h-dvh">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
