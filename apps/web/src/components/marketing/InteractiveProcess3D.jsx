"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { useState } from "react";

export default function InteractiveProcess3D({
  locale = "en",
  steps = [],
  meta = {},
}) {
  const [active, setActive] = useState(0);
  const isAr = locale === "ar";
  const safeSteps = steps.length ? steps : [];
  const details = meta.details || [];
  const currentIndex = Math.min(active, Math.max(0, safeSteps.length - 1));
  const currentStep = safeSteps[currentIndex] || "";
  const currentDetail = details[currentIndex] || {};

  const youDoLabel = meta.youDoLabel || (isAr ? "دورك" : "What you do");
  const weDoLabel = meta.weDoLabel || (isAr ? "دورنا" : "What we handle");

  if (!safeSteps.length) return null;

  const progressPct =
    safeSteps.length > 1
      ? Math.round((currentIndex / (safeSteps.length - 1)) * 100)
      : 100;

  return (
    <div className="tsg-process-interactive" data-depth-3d>
      {/* Interactive step pills along progress rail */}
      <div className="tsg-process-rail-wrap">
        <div className="tsg-process-rail" aria-hidden="true">
          <span style={{ width: `${progressPct}%` }} />
        </div>
        <div
          className="tsg-process-tabs"
          role="tablist"
          aria-label={isAr ? "خطوات العمل" : "How we build your software"}
        >
          {safeSteps.map((stepTitle, index) => {
            const isSelected = index === currentIndex;
            const isPast = index < currentIndex;
            return (
              <button
                key={`${stepTitle}-${index}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`tsg-step-tab ${isSelected ? "is-active" : ""} ${isPast ? "is-done" : ""}`}
                onClick={() => setActive(index)}
              >
                <span className="tsg-step-num">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="tsg-step-name">{stepTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D elevated step spotlight card */}
      <div className="tsg-process-stage" role="tabpanel">
        <div className="tsg-process-stage-top">
          <div className="tsg-process-stage-badge">
            <Sparkles size={15} aria-hidden="true" />
            <span>
              {isAr
                ? `الخطوة ${currentIndex + 1} من ${safeSteps.length}`
                : `Step ${currentIndex + 1} of ${safeSteps.length}`}
            </span>
          </div>
          <div className="tsg-process-arrows">
            <button
              type="button"
              className="tsg-step-arrow-btn"
              onClick={() =>
                setActive((prev) => (prev - 1 + safeSteps.length) % safeSteps.length)
              }
              aria-label={isAr ? "الخطوة السابقة" : "Previous step"}
            >
              {isAr ? <ArrowRight size={17} /> : <ArrowLeft size={17} />}
            </button>
            <button
              type="button"
              className="tsg-step-arrow-btn"
              onClick={() => setActive((prev) => (prev + 1) % safeSteps.length)}
              aria-label={isAr ? "الخطوة التالية" : "Next step"}
            >
              {isAr ? <ArrowLeft size={17} /> : <ArrowRight size={17} />}
            </button>
          </div>
        </div>

        <h3 className="tsg-process-stage-title">{currentStep}</h3>

        {currentDetail.youDo || currentDetail.weDo ? (
          <div className="tsg-process-split">
            <div className="tsg-process-card is-you">
              <span className="tsg-process-card-tag">{youDoLabel}</span>
              <p>{currentDetail.youDo}</p>
            </div>
            <div className="tsg-process-card is-us">
              <span className="tsg-process-card-tag">
                <CheckCircle2 size={14} aria-hidden="true" />
                {weDoLabel}
              </span>
              <p>{currentDetail.weDo}</p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
