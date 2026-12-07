// src/app/layout.tsx  (or .jsx)
import "./globals.css";
import localFont from "next/font/local";

const plusJakartaSans = localFont({
  src: [
    {
      path: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "./fonts/plus-jakarta-sans-latin-wght-italic.woff2",
      weight: "200 800",
      style: "italic",
    },
  ],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://tecnurx.com"),
  title: "TecNurx | Device Repair, Protection & Flexible Payment Plans",
  description:
    "Get professional phone and laptop repairs with flexible payment plans, affordable pickup and delivery, and expert diagnostics across Nigeria.",
  openGraph: {
    title: "TecNurx | Device Repair, Protection & Flexible Payment Plans",
    description:
      "Get professional phone and laptop repairs with flexible payment plans, affordable pickup and delivery, and expert diagnostics across Nigeria.",
    url: "https://tecnurx.com",
    siteName: "TecNurx",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "TecNurx | Device Repair, Protection & Flexible Payment Plans",
    description:
      "Get professional phone and laptop repairs with flexible payment plans, affordable pickup and delivery, and expert diagnostics across Nigeria.",
  },
  verification: {
    google: "_epO2rCt_L3tMG5OHH9Y0zjOm4IBa9jxOsmSANFZq3g",
  },
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
    shortcut: "/favicon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html className={plusJakartaSans.variable}>
      <body className={plusJakartaSans.className}>{children}</body>
    </html>
  );
}
