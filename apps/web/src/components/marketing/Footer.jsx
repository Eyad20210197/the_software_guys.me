import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedinIcon,
  TiktokIcon,
} from "../icons/SocialIcons.jsx";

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
      : "We turn your idea into real software — faster and smarter.");
  const footerSummary =
    footer?.summary ||
    (isAr ? "© 2026 The Software Guys" : "© 2026 The Software Guys");

  const navHeading = messages.navigationTitle || (isAr ? "التنقل" : "Navigation");
  const contactHeading = messages.contactTitle || (isAr ? "تواصل معنا" : "Contact");
  const emailLabel = messages.emailUs || (isAr ? "راسلنا عبر البريد" : "Email Us");
  const naLabel = messages.notAvailable || (isAr ? "غير متاح حالياً" : "N/A");

  return (
    <footer className="footer-root">
      <div className="section-inner footer-inner">
        <div className="footer-grid">
          {/* Brand & Socials */}
          <div className="footer-brand">
            <a className="wordmark footer-mark" href="#top">
              THE SOFTWARE
              <br />
              GUYS
            </a>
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

          {/* Navigation Links */}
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

          {/* Direct Contacts */}
          <div className="footer-contact-col">
            <h4 className="footer-col-title">{contactHeading}</h4>
            <div className="footer-contacts">
              <a
                className="footer-contact-item"
                href="tel:0201070465452"
                aria-label={`Phone: 0201070465452`}
              >
                <span className="footer-contact-icon">
                  <Phone size={16} />
                </span>
                <span className="footer-contact-text" dir="ltr">
                  0201070465452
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

        {/* Footer Bottom / Copyright */}
        <div className="footer-bottom">
          <p className="copyright">{footerSummary}</p>
        </div>
      </div>
    </footer>
  );
}
