"use client";

import Image from "next/image";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { useEffect } from "react";

export default function ErrorPage({ error, reset, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const handleRetry = () => {
    if (typeof reset === "function") return reset();
    if (typeof retry === "function") return retry();
    window.location.reload();
  };

  return (
    <main className="tsg-state-page">
      <div className="tsg-state-card">
        <div className="tsg-state-mascot">
          <Image
            src="/assets/tsg-mascot.png"
            alt="The Software Guys mascot"
            width={120}
            height={160}
          />
        </div>
        <p className="tsg-eyebrow-dark">TEMPORARY HICCUP</p>
        <h1>
          Something slipped,
          <br />
          <span>let&apos;s reload it.</span>
        </h1>
        <p className="tsg-state-copy">
          Nothing is broken on your end. Tap the button below to refresh the page,
          or head back to our homepage.
        </p>
        <div className="tsg-state-actions">
          <button
            className="tsg-btn tsg-btn-blue"
            type="button"
            onClick={handleRetry}
          >
            <RotateCcw size={17} /> Try again
          </button>
          <Link className="tsg-btn tsg-btn-outline" href="/en">
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
