import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "Etelä-Savon Osakesäästäjät ry - Portfolio",
  description: "Salkun ja markkinoiden seurantaa",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-[#EAE6DF] text-slate-900 antialiased">
        <div className="w-full px-3 py-2 sm:px-5 lg:px-6 lg:py-2.5">
          {children}
        </div>
      </body>
    </html>
  );
}
