import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import Header from "@/components/Header";

export const metadata = {
  title: "Isoko · Second-hand goods marketplace",
  description: "Buy and sell second-hand goods. Contact the seller in one tap.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Header />
          <main>{children}</main>
          <footer className="footer">
            <div className="wrap">Isoko · Client–Server project · Next.js + Django + Supabase</div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
