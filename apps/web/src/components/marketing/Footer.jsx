import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import {
  buildWhatsAppUrl,
  STUDIO_PHONE_DISPLAY,
  STUDIO_PHONE_TEL,
} from "../../lib/contact-links.js";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedinIcon,
  TiktokIcon,
  WhatsAppIcon,
} from "../icons/SocialIcons.jsx";
import BrandLogo from "./BrandLogo.jsx";

function localHref(href, locale) {
  if (!href) return `/${locale}`;
  if (href.startsWith("/#")) return `/${locale}${href.slice(1)}`;
  return href;
}

export default function Footer({
  locale = "en",
  footer = null,
  navigation = [],
  messages = {},
}) {
  const isAr = locale === "ar";
  const footerTitle =
    footer?.title ||
    (isAr
      ? "نحوّل فكرتك إلى برمجيات حقيقية — بصورة أسرع وأذكى."
      : "Custom websites, mobile apps, and business systems — delivered faster, built to fit, and 100% yours.");
  const footerSummary =
    footer?.summary ||
    (isAr
      ? "© 2026 The Software Guys"
      : "© 2026 The Software Guys. All rights reserved.");

  const navHeading = messages.navigationTitle || (isAr ? "التنقل" : "Navigation");
  const contactHeading =
    messages.contactTitle || (isAr ? "تواصل معنا" : "Contact");
  const emailLabel =
    messages.emailUs || (isAr ? "راسلنا عبر البريد" : "Email us");
  const whatsappLabel =
    messages.whatsappUs || (isAr ? "تواصل عبر واتساب" : "Chat on WhatsApp");
  const whatsappUrl = buildWhatsAppUrl({ locale });
  const naLabel =
    messages.notAvailable || (isAr ? "غير متاح حالياً" : "Coming soon");

  return (
    <footer className="tsg-footer">
      <div className="tsg-shell tsg-footer-inner">
        <div className="tsg-footer-grid">
          <div className="tsg-footer-brand">
            <Link className="tsg-footer-logo-link" href={`/${locale}#top`}>
              <BrandLogo variant="dark" compact />
            </Link>
            <p>{footerTitle}</p>
            <div
              className="footer-socials"
              role="group"
              aria-label={isAr ? "روابط التواصل الاجتماعي" : "Social media links"}
            >
              <a
                className="footer-social-btn"
                href="https://instagram.com/software.guys"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Instagram: @software.guys"
              >
                <InstagramIcon size={18} />
              </a>

              <button
                type="button"
                disabled
                className="footer-social-btn is-disabled"
                aria-disabled="true"
                aria-label={`Facebook (${naLabel})`}
                title={`Facebook (${naLabel})`}
              >
                <FacebookIcon size={18} />
              </button>

              <button
                type="button"
                disabled
                className="footer-social-btn is-disabled"
                aria-disabled="true"
                aria-label={`TikTok (${naLabel})`}
                title={`TikTok (${naLabel})`}
              >
                <TiktokIcon size={18} />
              </button>

              <button
                type="button"
                disabled
                className="footer-social-btn is-disabled"
                aria-disabled="true"
                aria-label={`LinkedIn (${naLabel})`}
                title={`LinkedIn (${naLabel})`}
              >
                <LinkedinIcon size={18} />
              </button>
            </div>
          </div>

          {!!navigation.length && (
            <div className="footer-nav-col">
              <h4 className="footer-col-title">{navHeading}</h4>
              <nav className="footer-links" aria-label={navHeading}>
                {navigation.map((item) => (
                  <Link href={localHref(item.href, locale)} key={item.id}>
                    {item.title}
                  </Link>
                ))}
              </nav>
            </div>
          )}

          <div className="footer-contact-col">
            <h4 className="footer-col-title">{contactHeading}</h4>
            <div className="footer-contacts">
              <a
                className="footer-contact-item is-whatsapp"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={whatsappLabel}
              >
                <span className="footer-contact-icon">
                  <WhatsAppIcon size={16} />
                </span>
                <span className="footer-contact-text">{whatsappLabel}</span>
              </a>

              <a
                className="footer-contact-item"
                href={STUDIO_PHONE_TEL}
                aria-label={`Phone: ${STUDIO_PHONE_DISPLAY}`}
              >
                <span className="footer-contact-icon">
                  <Phone size={16} />
                </span>
                <span className="footer-contact-text" dir="ltr">
                  {STUDIO_PHONE_DISPLAY}
                </span>
              </a>

              <a
                className="footer-contact-item"
                href="mailto:softwareguys.support@gmail.com"
                aria-label={emailLabel}
              >
                <span className="footer-contact-icon">
                  <Mail size={16} />
                </span>
                <span className="footer-contact-text">{emailLabel}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="copyright">{footerSummary}</p>
          <Link className="tsg-footer-lang" href={`/${isAr ? "en" : "ar"}`}>
            {isAr ? "English" : "النسخة العربية"}
          </Link>
        </div>
      </div>
    </footer>
  );
}
