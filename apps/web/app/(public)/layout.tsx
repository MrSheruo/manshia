import type { Metadata } from "next";
import { Cairo } from "next/font/google"; // Using Cairo for primary Arabic font
import { getSession } from "@/lib/auth";
import { ThemeProvider } from "@/components/theme-provider";
import { Navbar } from "@/components/navbar";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700"], // Added more weights for better typography
});

export const metadata: Metadata = {
  title: "المنشية | منصة المواطن الذكية",
  description: "منصة متكاملة لمناقشة الأمور الحياتية الخاصة بالسكان في المنشية.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  
  // Transform session for Navbar prop (simplified user object)
  const user = session ? {
    name: session.full_name_ar,
    role: session.role
  } : null;

  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${cairo.variable} font-sans antialiased min-h-screen flex flex-col bg-background text-foreground`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Navbar user={user} />
          <main className="flex-1 pt-16"> {/* pad top for fixed navbar */}
            {children}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
