import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "CERA Circle — Business Execution & Identity Ecosystem",
  description:
    "Unified Personal & Business Identity, CERA Intelligence, Work Execution and Explore Ecosystem.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#08090C",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} dark`} data-theme="dark">
      <body className="font-[family-name:var(--font-jakarta)] antialiased min-h-screen bg-[var(--cera-bg)] text-[var(--cera-text)]">
        {children}
      </body>
    </html>
  );
}
