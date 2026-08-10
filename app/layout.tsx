import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit, Playfair_Display } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import ThemeSwitcher from "@/components/custom/switches/theme-switcher";
import { Toaster } from "@/components/ui/toast";
import Link from "next/link";

const playfairDisplayHeading = Playfair_Display({subsets:['latin'],variable:'--font-heading'});

const outfit = Outfit({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Loci",
  description: "Digital scrapbook for your memories",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("dark", "h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", outfit.variable, playfairDisplayHeading.variable)}
    >
      <body className="min-h-full flex flex-col">
        <Toaster>
          <header className="flex justify-between gap-2 p-4 bg-background mb-6">
            <Link href="/" className="self-center text-lg">Loci</Link>
            <ThemeSwitcher />
          </header>
          {children}
        </Toaster>
      </body>
    </html>
  );
}
