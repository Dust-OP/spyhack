"use client";

import { Bot, FileText, FlaskConical, LayoutDashboard, Route, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui-kit/sidebar";
import { BrandMark } from "./brand";

const PAGES = [
  { href: "/", title: "Overview", icon: LayoutDashboard },
  { href: "/how-ai-helps", title: "How AI helps", icon: Bot },
  { href: "/incidents/example", title: "Worked example", icon: Route },
  { href: "/incidents", title: "Incidents", icon: ShieldAlert },
  { href: "/reports", title: "Reports", icon: FileText },
  { href: "/evidence", title: "Test results", icon: FlaskConical },
];

export function AppSidebar({ account }: { account: ReactNode }) {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg">
              <Link href="/" onClick={() => setOpenMobile(false)}>
                <BrandMark className="mx-1 size-6! text-lav" />
                <span className="text-base font-semibold tracking-tight">CyberSight <span className="font-mono text-xs font-normal text-muted">2026</span></span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Northgate Logistics</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {PAGES.map(({ href, title, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton asChild tooltip={title} isActive={path === href}>
                    <Link href={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                      <Icon /><span>{title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>{account}</SidebarFooter>
    </Sidebar>
  );
}
