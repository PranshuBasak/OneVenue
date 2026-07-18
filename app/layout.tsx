import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneVenue AI · Smart Stadium Operations",
  description:
    "A privacy-first, accessible GenAI assistant for World Cup 2026 stadium operations, navigation, crowd response, and fan experience.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "OneVenue AI",
    description:
      "One stadium. One shared operational picture. One AI assistant for everyone.",
    images: [{ url: "/og.webp", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "OneVenue AI",
    description:
      "Connected stadium operations, accessibility, and fan experience.",
    images: ["/og.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
