import type { Metadata } from "next";
import { Fraunces, Montserrat } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-fraunces",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Kopi Rakyat — Cafe & Roastery Malang",
    template: "%s | Kopi Rakyat",
  },
  description:
    "Kopi Rakyat Cafe & Roastery Malang sejak 2013. Katalog kopi sangrai biji utuh dan bubuk pilihan dari Dampit dengan berbagai pilihan kemasan dan gilingan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${fraunces.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-base text-copy-primary font-sans">
        {children}
      </body>
    </html>
  );
}
