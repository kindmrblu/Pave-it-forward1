import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pave It Forward | Goodness has a destination",
  description: "A photo-first community marketplace for needs, offers, and good deeds.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
