"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui-kit/button";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = theme;
    try {
      localStorage.setItem("spyhack-theme", theme);
    } catch {}
  }
  return (
    <Button variant="outline" size="icon" onClick={toggle} aria-label="Switch between light and dark">
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  );
}
