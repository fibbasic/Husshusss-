import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Huss",
  description: "Stake, compete, and win on Huss.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-black text-[#E7E9EA] min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
