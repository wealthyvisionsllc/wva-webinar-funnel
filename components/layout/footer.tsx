import Image from "next/image";
import Link from "next/link";
import { brand, company } from "@/config/app";
import { landing } from "@/config/content";
import { CopyrightYear } from "@/components/layout/copyright-year";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <Image src={brand.logoWordmark} alt="Wealthy Visions Academy" width={160} height={76} />
            <p>{company.name}</p>
          </div>
          <nav aria-label="Main">
            {landing.nav.map((item) => (
              <a key={item.href} href={`/${item.href}`}>
                {item.label}
              </a>
            ))}
          </nav>
          <nav aria-label="Legal">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms and Conditions</Link>
            <Link href="/risk">Risk Disclosure</Link>
          </nav>
        </div>
        <p className="footer-risk">{landing.footerRisk}</p>
        <p>
          {company.legalName}, {company.address}. {company.email}
        </p>
        <p>
          © <CopyrightYear /> Wealthy Visions Academy. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
