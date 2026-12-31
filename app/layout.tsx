import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import { dark, shadcn } from "@clerk/themes";
import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { siteDescription, siteName, siteUrl } from "@/lib/site";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteName, template: `%s | ${siteName}` },
  description: siteDescription,
  applicationName: siteName,
  openGraph: { siteName, type: "website", title: siteName, description: siteDescription },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={cn("dark font-sans", geist.variable)}>
      <body className={`${bricolage.variable} min-h-screen antialiased`} suppressHydrationWarning>
        <ClerkProvider
          appearance={{
            theme: [shadcn, dark],
            options: {
              // Hides Clerk's "Development mode" label while the app uses a development
              // instance. Switch to a production instance (needs your own domain) before launch.
              unsafe_disableDevelopmentModeWarnings: true,
              privacyPageUrl: "/privacy",
              termsPageUrl: "/terms",
              helpPageUrl: "/help",
            },
            variables: {
              colorBackground: "#0f1838",
              colorPrimary: "#00e3fd",
              colorForeground: "#f8fafc",
              colorNeutral: "#94a3b8",
              borderRadius: "0.9rem",
            },
            elements: {
              socialButtonsBlockButton:
                "border-white/10 bg-white/5 text-white hover:bg-white/10",
              formButtonPrimary:
                "bg-linear-to-r from-[#6b5bff] to-[#00e3fd] text-[#040a28] shadow-none",
            },
          }}
        >
          {children}
        </ClerkProvider>
        <Analytics />
      </body>
    </html>
  );
}
