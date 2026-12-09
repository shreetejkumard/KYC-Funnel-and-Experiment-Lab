import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KYC Funnel & Experiment Lab",
  description:
    "Interactive KYC onboarding funnel simulator, segment diagnostics, A/A sanity check, A/B experiment comparison, and ship/iterate/kill decision lab.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#faf8f4] text-[#1c1917] flex flex-col selection:bg-[#e8f3ec] selection:text-[#1b5e3f]">
        {children}
      </body>
    </html>
  );
}
