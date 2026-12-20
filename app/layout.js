import "./globals.css";
import Link from "next/link";
import AdaChat from "@/components/AdaChat";

export const metadata = {
  title: { default: "Copperkettle Coffee Club (fictional demo)", template: "%s · Copperkettle (demo)" },
  description: "Help center for Copperkettle Coffee Club, a fictional company used for customer-service training.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="demo-banner" role="note">
          Training demo: Copperkettle Coffee Club is a fictional company. Nothing here is for sale.{" "}
          <Link href="/about-this-demo">About this demo</Link>
        </div>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand">
              <span className="logo" aria-hidden="true">◉</span> Copperkettle <span className="brand-sub">Coffee Club</span>
            </Link>
            <nav aria-label="Main">
              <Link href="/shop">Shop</Link>
              <Link href="/plans">Plans</Link>
              <Link href="/help">Help Center</Link>
              <Link href="/account">My Account</Link>
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            Copperkettle Care: Monday–Friday, 8:00 am – 6:00 pm Pacific Time · care@copperkettle.example
            <br />
            Fictional company created for learning purposes. Not affiliated with any real business.
          </div>
        </footer>
        <AdaChat />
      </body>
    </html>
  );
}
