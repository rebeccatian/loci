import type { Metadata } from "next";
import { Outfit, Playfair_Display } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";

const playfairDisplayHeading = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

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
      className={cn(
        "h-full",
        "antialiased",
        "font-sans",
        outfit.variable,
        playfairDisplayHeading.variable,
      )}
    >
      <body className="flex min-h-dvh flex-col has-[>.map-page]:h-dvh">
        <header className="flex shrink-0 justify-between gap-2 p-4 bg-amber-50 border-dashed border-b z-10">
          <Link href="/" className="self-center text-lg">
            Loci
          </Link>
        </header>
        {children}
      </body>
    </html>
  );
}
