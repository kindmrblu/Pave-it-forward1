import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pave It Forward | Goodness has a destination",
  description: "A photo-first community marketplace for needs, offers, and good deeds.",
  applicationName: "Pave It Forward",
  openGraph: {
    title: "Pave It Forward",
    description: "Goodness has a destination. Every deed leaves a footprint.",
    siteName: "Pave It Forward",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#102A43",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
