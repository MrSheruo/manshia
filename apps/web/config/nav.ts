export type NavItem = {
  title: string;
  href: string;
  access: "public" | "admin" | "auth";
};

export const navConfig: NavItem[] = [
  {
    title: "الرئيسية",
    href: "/",
    access: "public",
  },
  {
    title: "صوت الآن",
    href: "/vote",
    access: "public",
  },
  {
    title: "لوحة التحكم",
    href: "/dashboard",
    access: "admin",
  },
];
