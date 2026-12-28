import { PanelShell } from "@/components/PanelShell";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requirePageSession();
  return (
    <PanelShell
      workshopName={session.workshopName}
      workshopIsDemo={session.workshopIsDemo}
      userName={session.fullName}
    >
      {children}
    </PanelShell>
  );
}
