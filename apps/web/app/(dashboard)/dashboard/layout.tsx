import type { Metadata } from "next";
import { Cairo } from "next/font/google"; // Using Cairo for primary Arabic font
import { getSession } from "@/lib/auth";
import { ThemeProvider } from "@/components/theme-provider";
import "../../(public)/globals.css";
import { SidebarProvider, SidebarTrigger } from "@/components/shadcn/sidebar";
import { AppSidebar } from "@/components/dashboard-ui/app-sidebar";
import { redirect } from "next/navigation";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700"], // Added more weights for better typography
});

export const metadata: Metadata = {
  title: "المنشية | منصة المواطن الذكية",
  description:
    "منصة متكاملة لمناقشة الأمور الحياتية الخاصة بالسكان في المنشية.",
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
  if (!session) {
    redirect("/auth");
  }
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body
        className={`${cairo.variable} font-sans antialiased min-h-screen flex flex-col bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SidebarProvider>
            <main className="flex flex-1">
              <AppSidebar session={session} />
              {children}
            </main>
          </SidebarProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
