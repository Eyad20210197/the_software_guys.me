import Image from "next/image";

export default function BrandLogo({
  variant = "light",
  compact = false,
  className = "",
}) {
  if (variant === "light") {
    return (
      <span className={`tsg-brand-lockup is-light ${compact ? "is-compact" : ""} ${className}`}>
        <Image
          src="/assets/tsg-lockup-white.png"
          alt="The Software Guys"
          width={180}
          height={105}
          priority={!compact}
          className="tsg-lockup-img"
        />
      </span>
    );
  }

  return (
    <span className={`tsg-brand-lockup is-dark ${compact ? "is-compact" : ""} ${className}`}>
      <Image
        src="/assets/tsg-mascot.png"
        alt=""
        width={42}
        height={56}
        aria-hidden="true"
        className="tsg-brand-mascot-icon"
      />
      <span className="tsg-brand-wordmark">
        <strong>THE SOFTWARE</strong>
        <span>GUYS</span>
      </span>
    </span>
  );
}
