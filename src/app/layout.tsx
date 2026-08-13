import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Discover Admin Panel",
  description: "Grain Storage Moisture Monitoring System - Agricultural educational content management system for managing discover content, categories, and ordering.",
  keywords: ["Discover", "Admin", "Grain Storage", "Moisture Monitoring", "Agriculture", "CMS", "Content Management"],
  authors: [{ name: "Discover Admin" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "Discover Admin Panel",
    description: "Grain Storage Moisture Monitoring System - Content Management",
    siteName: "Discover Admin",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Discover Admin Panel",
    description: "Grain Storage Moisture Monitoring System - Content Management",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
