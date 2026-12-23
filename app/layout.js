import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata = {
  title: "INDmoney Product Pulse (student project)",
  description: "Turns public INDmoney reviews into a weekly product note and a fee explanation, saved only after approval.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN">
      <body className={font.className}>{children}</body>
    </html>
  );
}
