import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <main className="tsg-state-page">
      <div className="tsg-state-card">
        <div className="tsg-state-mascot">
          <Image
            src="/assets/tsg-mascot.png"
            alt="The Software Guys mascot"
            width={120}
            height={160}
            priority
          />
        </div>
        <p className="tsg-eyebrow-dark">404 · PAGE NOT FOUND</p>
        <h1>
          Looks like this page
          <br />
          <span>took a detour.</span>
        </h1>
        <p className="tsg-state-copy">
          The page you&apos;re looking for isn&apos;t here or hasn&apos;t been published yet.
          Let&apos;s get you back to the main studio.
        </p>
        <div className="tsg-state-actions">
          <Link className="tsg-btn tsg-btn-blue" href="/en">
            Back to Home <ArrowRight size={17} />
          </Link>
          <Link className="tsg-btn tsg-btn-outline" href="/en/start-project">
            Start a Project
          </Link>
        </div>
      </div>
    </main>
  );
}
