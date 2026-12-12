"use client";

import { EllipsisVertical, LogIn, LogOut, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui-kit/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui-kit/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui-kit/sidebar";
import type { User } from "@/lib/auth/session";

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export function AccountMenu({ user }: { user: User | null }) {
  const { isMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" aria-label="Account">
              <Avatar className="size-8 rounded-lg">
                {user?.picture && <AvatarImage src={user.picture} alt="" referrerPolicy="no-referrer" />}
                <AvatarFallback className="rounded-lg">{user ? initials(user.name) : <UserRound className="size-4" />}</AvatarFallback>
              </Avatar>
              <span className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user?.name ?? "Guest"}</span>
                <span className="truncate text-xs text-muted">{user?.email ?? "Not signed in"}</span>
              </span>
              <EllipsisVertical className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-52" side={isMobile ? "bottom" : "right"} align="end">
            {/* Both choices end at the login page. Logging out also clears the guest pass. */}
            <form action="/auth/logout" method="post">
              <DropdownMenuItem asChild onSelect={(e) => e.preventDefault()}>
                <button type="submit" className="w-full cursor-pointer">{user ? <><LogOut /> Log out</> : <><LogIn /> Sign in</>}</button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
