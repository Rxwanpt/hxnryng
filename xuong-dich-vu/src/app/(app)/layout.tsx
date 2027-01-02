import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppAuthState } from "@/lib/suite-auth-db";
import { SUITE_COOKIE_NAME, verifySuiteToken } from "@/lib/suite-auth-edge";
import { getSuiteConfig } from "@/lib/suite-auth-node";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const authState = await getAppAuthState();
  if (authState.lockEnabled) {
    const cfg = getSuiteConfig();
    const cookieStore = await cookies();
    const token = cookieStore.get(SUITE_COOKIE_NAME)?.value;
    const ok = await verifySuiteToken(token, cfg.secret, authState.pwVersion);
    if (!ok) {
      const hdrs = await headers();
      const rawNext = hdrs.get("x-suite-next") || "/dashboard";
      const safeNext =
        rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
      redirect(`/suite-login?next=${encodeURIComponent(safeNext)}`);
    }
  }

  const user = await requirePageAuth();

  const [company, openWarningsCount] = await Promise.all([
    prisma.companySetting.findUnique({
      where: { id: "default" },
      select: { name: true, department: true },
    }),
    prisma.dataWarning.count({
      where: { status: "NEEDS_ADMIN_REVIEW", resolvedAt: null },
    }),
  ]);

  const headerTitle = company ? company.department : "Xưởng Dịch vụ";

  return (
    <AppShell user={user} companyName={headerTitle} openWarningsCount={openWarningsCount}>
      {children}
    </AppShell>
  );
}
