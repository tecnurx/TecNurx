import "@/app/globals.css";
import CustomToast from "@/components/CustomToast";

// export const metadata = {
//   title: "Auth | TecNurx",
//   description: "Fast, reliable device repair and insurance",
//   icons: {
//     icon: "/favicon.png",
//     apple: "/favicon.png",
//     shortcut: "/favicon.png",
//   },
// };

export default function AuthLayout({ children }) {
  return (
    <div>
      <main>{children}</main>
      <CustomToast />
    </div>
  );
}
