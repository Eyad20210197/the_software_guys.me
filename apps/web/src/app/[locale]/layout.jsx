import "../globals.css";
import "../../styles/public-studio.css";
import { notFound } from "next/navigation";
import { Cairo, DM_Sans, Space_Grotesk } from "next/font/google";
import { getDictionary, isLocale } from "../i18n.js";
import AnalyticsTracker from "../../components/AnalyticsTracker.jsx";
import FloatingContactWidget from "../../components/marketing/FloatingContactWidget.jsx";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const defaultMetadata = {
  title: "The Software Guys — Custom Software, Websites & Mobile Apps",
  description:
    "Websites, mobile apps, and custom business systems built around how your company actually runs — delivered fast, priced clearly, and 100% yours.",
  icons: {
    icon: [
      { url: "/assets/tsg-favicon.png", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/assets/tsg-favicon.png",
    apple: "/assets/tsg-favicon.png",
  },
};

export async function generateMetadata({ params }) {
  const { locale } = await params;
  if (!isLocale(locale)) return defaultMetadata;
  const dictionary = getDictionary(locale);
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    ),
    title: dictionary.metadata.title,
    description: dictionary.metadata.description,
    icons: defaultMetadata.icons,
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      title: "TSG Staff",
      statusBarStyle: "default",
    },
  };
}

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "ar" }];
}

export default async function RootLayout({ children, params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = getDictionary(locale);
  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${dmSans.variable} ${spaceGrotesk.variable} ${cairo.variable}`}
    >
      <body>
        <AnalyticsTracker locale={locale} />
        {children}
        <FloatingContactWidget
          locale={locale}
          text={dictionary.publicSite.quickContact}
        />
      </body>
    </html>
  );
}
