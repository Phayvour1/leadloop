import type { Metadata, Viewport } from "next";
import { Fragment_Mono, Hanken_Grotesk } from "next/font/google";
import { Toaster } from "sonner";

import "./globals.css";

const sans = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });
const mono = Fragment_Mono({ variable: "--font-fragment", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: {
    default: "Leadloop: inbound lead qualification for agencies and studios",
    template: "%s · Leadloop",
  },
  description:
    "Leadloop scores every inbound enquiry against your ideal client profile, drafts the first reply and routes it: book a call, nurture, or archive.",
};

export const viewport: Viewport = { themeColor: "#09090b", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        <Toaster
          position="bottom-right"
          theme="dark"
          toastOptions={{
            classNames: {
              toast: "!bg-raised !border-border-strong !text-foreground !rounded-md !shadow-2xl !font-sans",
              description: "!text-muted",
            },
          }}
        />
      </body>
    </html>
  );
}
