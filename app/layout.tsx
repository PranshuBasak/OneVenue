import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneVenue AI · Unity Arena",
  description:
    "An accessible, multilingual stadium operations and fan-experience decision-support demo.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "OneVenue AI",
    description:
      "One stadium. One shared operational picture. One AI assistant for everyone.",
    images: ["/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "OneVenue AI",
    description:
      "Connected stadium operations, accessibility, and fan experience.",
    images: ["/og.png"],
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
