import Link from "next/link";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Navigation } from "@/components/estate/navigation";
import { AnimatedTabIcon } from "@/components/estate/tab-icon/animated-tab-icon";
import { DATA } from "@/data/resume";
import "./globals.css";
const display = localFont({
  src: "../../public/fonts/ClashDisplay-Semibold.ttf",
  variable: "--font-display",
  display: "swap",
});
const title = "Dhanraj Gangnaik | Engineer, Builder & Technology Explorer";
const description =
  "Explore the engineering portfolio of Dhanraj Gangnaik, covering cybersecurity, artificial intelligence, cloud infrastructure, distributed systems, automation and emerging technologies.";
export const metadata: Metadata = {
  metadataBase: new URL(DATA.url),
  title: { default: title, template: "%s | Dhanraj Gangnaik" },
  description,
  alternates: { canonical: "/" },
  authors: [{ name: DATA.name }],
  openGraph: {
    title,
    description,
    url: DATA.url,
    siteName: DATA.name,
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/opengraph-image"],
  },
  robots: { index: true, follow: true },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Person",
      name: DATA.name,
      url: DATA.url,
      description,
      sameAs: [
        DATA.contact.social.GitHub.url,
        DATA.contact.social.LinkedIn.url,
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: DATA.name,
      url: DATA.url,
      description,
    },
  ];
  return (
    <html lang="en">
      <body className={display.variable}>
        <AnimatedTabIcon />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
        <div className="estate">
          <Navigation />
          <main id="main">{children}</main>
          <footer className="footer">
            <span>© {new Date().getFullYear()} Dhanraj Gangnaik</span>
            <span>BUILT WITH INTENTION. DRIVEN BY CURIOSITY.</span>
            <Link href="/#home">Back to the beginning ↑</Link>
          </footer>
        </div>
      </body>
    </html>
  );
}
