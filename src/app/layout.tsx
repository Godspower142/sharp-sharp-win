import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sharp Sharp Wins",
  description: "Mobile-first casual gaming and skill challenges for Nigeria",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans bg-white text-ink">
        {children}
      </body>
    </html>
  );
}
