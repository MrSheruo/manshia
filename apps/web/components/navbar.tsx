"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/shadcn/button";
import { Menu, X, User } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { navConfig, NavItem } from "@/config/nav";
import { useUIStore } from "@/lib/store";
import { isAdminRole } from "@/lib/roles";

interface NavbarProps {
  user?: {
    name: string;
    role: string;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const { isNavHidden, isNavScrolled, setNavHidden, setNavScrolled } =
    useUIStore();
  const pathname = usePathname();

  React.useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Handle transparent/scrolled state
      if (currentScrollY > 50) {
        setNavScrolled(true);
      } else {
        setNavScrolled(false);
      }

      // Handle hide/show on scroll
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setNavHidden(true);
      } else {
        setNavHidden(false);
      }

      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [setNavHidden, setNavScrolled]);

  const filteredNav = navConfig.filter((item) => {
    if (item.access === "public") return true;
    if (item.access === "admin") return isAdminRole(user?.role);
    if (item.access === "auth") return !!user;
    return false;
  });

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 transform",
        isNavHidden ? "-translate-y-full" : "translate-y-0",
        isNavScrolled
          ? "bg-background/80 backdrop-blur-md border-b border-border shadow-sm py-2"
          : "bg-transparent py-4"
      )}
    >
      <div className="container mx-auto px-4 flex items-center justify-between">
        {/* Logo */}
        <Link
          href="/"
          className="font-bold text-2xl flex items-center gap-2"
          onClick={() => setIsOpen(false)}
        >
          <span className="text-primary text-3xl">منشية</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          {filteredNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-sm font-medium transition-colors hover:text-primary",
                pathname === item.href
                  ? "text-primary font-semibold"
                  : "text-muted-foreground"
              )}
            >
              {item.title}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-4">
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-foreground/80 font-medium">
                {user.name}
              </span>
              <form action="/api/auth/logout" method="POST">
                <Button variant="outline" size="sm" type="submit">
                  خروج
                </Button>
              </form>
            </div>
          ) : (
            <Link href="/auth">
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-emerald-600"
              >
                دخول
              </Button>
            </Link>
          )}
        </div>

        {/* Mobile Toggle */}
        <div className="flex md:hidden items-center gap-4">
          <ThemeToggle />
          <Button
            size="icon"
            className="bg-primary text-primary-foreground hover:bg-emerald-600"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-background border-b border-border p-4 shadow-lg animate-in slide-in-from-top-5">
          <nav className="flex flex-col gap-4">
            {filteredNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-lg font-medium p-2 rounded-md hover:bg-muted transition-colors",
                  pathname === item.href
                    ? "text-primary bg-muted/50"
                    : "text-foreground"
                )}
                onClick={() => setIsOpen(false)}
              >
                {item.title}
              </Link>
            ))}
            <div className="border-t border-border pt-4 mt-2">
              {user ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 p-2">
                    <User className="h-5 w-5 text-primary" />
                    <span className="font-medium">{user.name}</span>
                  </div>
                  <form
                    action="/api/auth/logout"
                    method="POST"
                    className="w-full"
                  >
                    <Button
                      variant="destructive"
                      className="w-full justify-start"
                      type="submit"
                    >
                      تسجيل الخروج
                    </Button>
                  </form>
                </div>
              ) : (
                <Link href="/auth" onClick={() => setIsOpen(false)}>
                  <Button className="w-full">تسجيل الدخول / إنشاء حساب</Button>
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
