import Image from "next/image";
import Link from "next/link";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Damru × Sannidhyam";

export function SiteHeader({
  theme = "neutral",
  showBackHome = false,
}: {
  theme?: "mafia" | "prison" | "neutral";
  showBackHome?: boolean;
}) {
  const accentText =
    theme === "mafia"
      ? "text-[#E9D3A4]"
      : theme === "prison"
        ? "text-[#EAD8B0]"
        : "text-[#EAD8B0]";

  const borderClass =
    theme === "mafia"
      ? "border-[#7A0F10]/50 bg-[#0A0506]/90"
      : theme === "prison"
        ? "border-[#C9A24B]/30 bg-[#121212]/90"
        : "border-white/10 bg-[#0A0506]/90";

  return (
    <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${borderClass}`}>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5">
        <Link
          href="/"
          aria-label="Damru × Sannidhyam Home"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-transform hover:scale-105"
        >
          <Image
            src="/logos/damru.png"
            alt="Damru logo"
            width={44}
            height={44}
            className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C9A24B]/40"
            priority
          />
        </Link>

        <div className="flex flex-col items-center text-center min-w-0">
          <Link
            href="/"
            className={`truncate text-sm font-semibold tracking-wider uppercase sm:text-base ${accentText}`}
            style={{ fontFamily: "var(--font-label, inherit)" }}
          >
            {siteName}
          </Link>
          {showBackHome && (
            <Link
              href="/"
              className="text-xs text-[#B9B1A6] underline-offset-2 hover:underline"
            >
              ← All games
            </Link>
          )}
        </div>

        <Link
          href="/"
          aria-label="Sannidhyam"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-transform hover:scale-105"
        >
          <Image
            src="/logos/sannidhyam.png"
            alt="Sannidhyam logo"
            width={44}
            height={44}
            className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C9A24B]/40"
            priority
          />
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter({ theme = "neutral" }: { theme?: "mafia" | "prison" | "neutral" }) {
  const borderClass =
    theme === "mafia"
      ? "border-[#7A0F10]/40 text-[#B9B1A6]"
      : theme === "prison"
        ? "border-[#C9A24B]/25 text-[#A8A296]"
        : "border-white/10 text-[#B9B1A6]";

  return (
    <footer className={`mt-auto border-t px-4 py-6 text-center text-xs sm:text-sm ${borderClass}`}>
      <p>Pre-registration for 28 &amp; 29 Nov 2026</p>
      <p className="mt-1 opacity-75">Damru × Sannidhyam • Campus Escape Games</p>
    </footer>
  );
}
