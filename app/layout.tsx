import type { Metadata, Viewport } from "next";
import { Outfit, Playfair_Display } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import Link from "next/link";

const playfairDisplayHeading = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const viewport: Viewport = { viewportFit: "cover" };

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
      <body className="flex min-h-dvh flex-col">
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
