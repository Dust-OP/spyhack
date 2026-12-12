import { Suspense, type ReactNode } from "react";
import { AiWatch } from "@/components/ai-watch";
import { AccountMenu } from "@/components/shell/account-menu";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Separator } from "@/components/ui-kit/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui-kit/sidebar";
import { Skeleton } from "@/components/ui-kit/skeleton";
import { TooltipProvider } from "@/components/ui-kit/tooltip";
import { getUser } from "@/lib/auth/session";

async function Account() {
  return <AccountMenu user={await getUser()} />;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar account={<Suspense fallback={<Skeleton className="h-12 w-full" />}><Account /></Suspense>} />
        <SidebarInset className="min-w-0">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 lg:px-6">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />
            <p className="hidden text-sm text-accent sm:block">Simulation · No live actions</p>
            <div className="ml-auto flex items-center gap-2"><AiWatch /><ThemeToggle /></div>
          </header>
          <div className="mx-auto w-full max-w-[1480px] min-w-0 flex-1 p-4 md:p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
