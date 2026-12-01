import type { ReactNode } from "react";

import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";

export default function WebsiteLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}