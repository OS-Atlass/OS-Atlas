import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Open Source Tracker - Manage Your Contributions",
  description: "A comprehensive platform to discover, track, and manage your contributions to open source projects. Keep all your pull requests, issues, and project insights in one place.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
