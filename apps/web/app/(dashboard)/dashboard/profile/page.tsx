import { getSession } from "@/lib/auth";
import { getUserById } from "@/lib/db/users";
import { getActiveAddressAreas } from "@/lib/db/address";
import { ProfileForm } from "@/components/dashboard-ui/forms/profile-form";
import { redirect } from "next/navigation";
import { SidebarTrigger } from "@/components/shadcn/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) {
    redirect("/");
  }

  const user = await getUserById(session.id);
  const areasRaw = await getActiveAddressAreas();
  const areas = areasRaw.map((r) => ({ id: r.id, name_ar: r.name_ar }));

  if (!user) {
    return <div>المستخدم غير موجود</div>;
  }

  return (
    <div className="flex flex-col p-4 w-full gap-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <h1 className="text-3xl font-bold mb-2">الملف الشخصي</h1>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>

      <div className="md:w-3xl w-full lg:m-16">
        <div className="animate-in fade-in">
          <div className="mb-6">
            <p className="text-muted-foreground">عرض وتعديل بياناتك الشخصية.</p>
          </div>

          <div className="space-y-6">
            {/* Info Card - Read Only */}
            <div className="bg-muted/50 p-4 rounded-lg border space-y-2">
              <h2 className="font-semibold text-lg mb-4">بيانات أساسية</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-sm text-muted-foreground block">
                    الاسم
                  </span>
                  <span className="font-medium">{user.full_name_ar}</span>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground block">
                    الرقم القومي (آخر 4 أرقام)
                  </span>
                  <span className="font-medium font-mono">
                    {user.national_id_last4}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground block">
                    تاريخ الميلاد
                  </span>
                  <span className="font-medium" dir="ltr">
                    {user.birth_date
                      ? new Date(user.birth_date).toLocaleDateString("en-GB")
                      : "-"}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground block">
                    الصلاحية
                  </span>
                  <span className="font-medium">
                    {user.role === "super_admin"
                      ? "مدير أعلى"
                      : user.role === "admin"
                      ? "مدير نظام"
                      : "مستخدم"}
                  </span>
                </div>
              </div>
            </div>

            {/* Editable Form */}
            <ProfileForm
              user={{
                phone: user.phone,
                address_area_id: user.address_area_id || null,
              }}
              areas={areas}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

