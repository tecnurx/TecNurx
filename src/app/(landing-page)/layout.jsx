import "@/app/globals.css";
import Navbar from "@/components/navbar/Navbar";
import ScrollToTopButton from "@/components/ScrollToTopButton";

export const metadata = {
  title: "TecNurx | Device Repair, Protection & Flexible Payment Plans",
  description:
    "Get professional phone and laptop repairs with flexible payment plans, affordable pickup and delivery, and expert diagnostics across Nigeria.",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
    shortcut: "/favicon.png",
  },
};

export default function LandingLayout({ children }) {
  return (
    <div className="layout-wrapper">
      <Navbar />
      <main>{children}</main>
      <ScrollToTopButton />
    </div>
  );
}
