import type { Metadata, Viewport } from "next";
import { fontVariables } from "./fonts";
import { Motion } from "@/components/ui/Motion";
import "./globals.css";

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
    <html lang="en" className={fontVariables}>
      <body className="antialiased">
        <Motion>{children}</Motion>
      </body>
    </html>
  );
}
