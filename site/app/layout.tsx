import type { Metadata } from "next";
import "../src/web/styles/index.css";
import "../src/web/styles/App.css";

export const metadata: Metadata = {
  title: "Bông — Góc dạy học",
  description: "Lịch học và chốt học phí cho giáo viên.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
