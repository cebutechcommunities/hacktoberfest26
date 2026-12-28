import type { Metadata } from "next";
import { headers } from "next/headers";
import { homeTitle, homeDescription, metadataOrigin, socialMetadata } from "@/lib/seo";
import { Motion } from "@/components/motion";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const origin = metadataOrigin(requestHeaders.get("host"));
  return {
    title: {
      default: homeTitle,
      template: "%s | Hacktoberfest Cebu",
    },
    description: homeDescription,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        { url: "/images/brand/icon.png", type: "image/png", sizes: "192x192" },
      ],
      apple: "/apple-touch-icon.png",
    },
    metadataBase: new URL(origin),
    ...socialMetadata(homeTitle, homeDescription, "/"),
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Motion />
      </body>
    </html>
  );
}
