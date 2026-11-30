import type { Metadata } from "next";
import { Josefin_Sans, Lora, Mrs_Saint_Delafield } from "next/font/google";
import "./globals.css";
const display = Josefin_Sans({ subsets: ["latin"], weight: ["600", "700"], variable: "--f-display" });
const body = Lora({ subsets: ["latin"], variable: "--f-body" });
const script = Mrs_Saint_Delafield({ subsets: ["latin"], weight: "400", variable: "--f-script" });
export const metadata: Metadata = {
  title: "Silent turnup | Game nights, parties and experiences",
  description: "Join Silent turnup for game nights, socials and live entertainment in Nairobi. Book tickets with M-Pesa.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${script.variable}`}>
      <body>{children}</body>
    </html>
  );
}
