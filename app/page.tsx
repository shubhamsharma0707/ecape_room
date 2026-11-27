import { LandingClient } from "@/components/LandingClient";
import { SiteFooter, SiteHeader } from "@/components/Logos";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#0A0506] text-[#EAD8B0]">
      <SiteHeader theme="neutral" />
      <LandingClient />
      <SiteFooter theme="neutral" />
    </div>
  );
}
