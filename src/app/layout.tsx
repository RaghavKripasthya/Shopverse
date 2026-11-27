import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/components/cart/CartProvider";
import { getSession } from "@/lib/session";
import { storeConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: `${storeConfig.name} — Shop everything you love`, template: `%s | ${storeConfig.name}` },
  description: "Electronics, fashion, home, beauty and more with fast delivery across India.",
  metadataBase: new URL(storeConfig.appUrl),
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <CartProvider loggedIn={!!session}>
          <Header user={session ? { name: session.name, role: session.role } : null} />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
