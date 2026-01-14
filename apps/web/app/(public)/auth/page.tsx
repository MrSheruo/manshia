import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/shadcn/tabs";
import { RegisterForm } from "@/components/RegisterForm";
import { LoginForm } from "@/components/LoginForm";
import Link from "next/link";

export default async function AuthPage() {
  const session = await getSession();
  if (session) {
    redirect("/vote");
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-24 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-64 h-64 bg-primary/10 rounded-full blur-[80px]" />
        <div className="absolute bottom-20 left-20 w-64 h-64 bg-blue-500/10 rounded-full blur-[80px]" />
      </div>

      <div className="w-full max-w-lg relative z-10">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 mb-8 text-2xl font-bold text-primary hover:text-primary/80 transition-colors"
        >
          <span>← منشية</span>
        </Link>

        <Card className="border-border/50 bg-card/80 backdrop-blur-md shadow-lg">
          <CardHeader className="space-y-1 pb-4 text-center">
            <CardTitle className="text-2xl font-bold">مرحباً بك</CardTitle>

            <p className="text-xl text-red-500">
              لو معندكش حساب قبل كدا اضغط علي إنشاء حساب
            </p>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" dir="rtl" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">تسجيل الدخول</TabsTrigger>
                <TabsTrigger value="register">إنشاء حساب</TabsTrigger>
              </TabsList>

              <TabsContent
                value="login"
                className="animate-in fade-in-50 slide-in-from-bottom-2 duration-300"
              >
                <LoginForm />
              </TabsContent>

              <TabsContent
                value="register"
                className="animate-in fade-in-50 slide-in-from-bottom-2 duration-300"
              >
                <RegisterForm />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
