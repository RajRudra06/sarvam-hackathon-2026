import type { Metadata, Viewport } from "next";
import { fontVariables } from "./fonts";
import { Motion } from "@/components/ui/Motion";
import "./globals.css";
import { THEME_SCRIPT } from "@/lib/client/theme";

export const metadata: Metadata = {
  title: "Kahani Saathi",
  description: "Snap a page of your child's book. Its hero tells the story in your home language, plays with your child, then your child teaches it back.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1c2050",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Morning or night, set before the first paint (see src/lib/client/theme.ts). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Motion>{children}</Motion>
      </body>
    </html>
  );
}
