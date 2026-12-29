import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/config/app";
import { landing } from "@/config/content";

export function FunnelHeader({ action }: { action?: ReactNode }) {
  return (
    <>
      <div className="dsc-bar" role="region" aria-label="Risk disclosure">
        <div className="wrap">
          <p>{landing.footerRisk}</p>
          <Link href="/risk">Risk Disclosure</Link>
        </div>
      </div>
      <header className="site-header funnel-header">
        <div className="wrap nav">
          <Link href="/" className="logo" aria-label="Wealthy Visions Academy home">
            <Image src={brand.logoMark} alt="" width={42} height={30} />
            <Image src={brand.logoWordmark} alt="Wealthy Visions Academy" width={132} height={62} />
          </Link>
          <div className="funnel-header-actions">
            {action ?? (
              <Link href="/" className="ghost">
                Back to masterclass
              </Link>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

export function FunnelLoading({ label }: { label: string }) {
  return (
    <>
      <FunnelHeader />
      <main id="main" className="funnel-shell">
        <div className="wrap">
          <div className="funnel-loading panel">
            <p className="eyebrow">Wealthy Visions Academy</p>
            <p>{label}</p>
          </div>
        </div>
      </main>
    </>
  );
}
