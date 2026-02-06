import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "Algorithmic Observatory",
  description:
    "Live data visualizations exploring physics, networks, and the digital world",
  openGraph: {
    title: "Algorithmic Observatory",
    description:
      "Live data visualizations exploring physics, networks, and the digital world",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-bg text-white min-h-screen antialiased">
        <Nav />
        <main>{children}</main>
      </body>
    </html>
  );
}
