import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Administración",
  applicationName: "Tragolandia Admin",
  manifest: "/admin.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Tragolandia Admin",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/favicon.ico",
    apple: [{ url: "/brand/admin-180.png", sizes: "180x180", type: "image/png" }],
  },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
