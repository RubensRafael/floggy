import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "fullstack-repo",
  description: "Auth + Note CRUD starter",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
