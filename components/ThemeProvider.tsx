import type { ReactNode } from "react";

export function ThemeProvider({
  theme,
  children,
  className = "",
}: {
  theme: "mafia" | "prison";
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-theme={theme}
      className={`min-h-screen flex flex-col bg-[var(--bg)] text-[var(--smoke)] ${className}`}
    >
      {children}
    </div>
  );
}
