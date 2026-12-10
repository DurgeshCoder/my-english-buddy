import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "My English Buddy",
  description: "Reading & Speaking Fluency Studio — backend and admin",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Apply the saved or system theme before first paint, on every page including sign-in. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("meb-theme");if(t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")}catch(e){}` }} />
      </head>
      <body className="min-h-full bg-background text-foreground">{children}</body>
    </html>
  );
}
