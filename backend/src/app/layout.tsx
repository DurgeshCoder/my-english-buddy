import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "My English Buddy",
  description: "Reading & Speaking Fluency Studio — backend and admin",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full bg-background text-foreground">{children}</body>
    </html>
  );
}
