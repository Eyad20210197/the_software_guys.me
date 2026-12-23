import { createLucideIcon } from "lucide-react";

/**
 * Lucide-compatible social media brand icons created with `createLucideIcon`.
 * Adheres strictly to Lucide's 24x24 viewBox and 2px stroke grid.
 */

export const InstagramIcon = createLucideIcon("Instagram", [
  ["rect", { width: "20", height: "20", x: "2", y: "2", rx: "5", ry: "5", key: "ig-rect" }],
  ["path", { d: "M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z", key: "ig-path" }],
  ["line", { x1: "17.5", x2: "17.51", y1: "6.5", y2: "6.5", key: "ig-line" }],
]);

export const FacebookIcon = createLucideIcon("Facebook", [
  ["path", { d: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z", key: "fb-path" }],
]);

export const LinkedinIcon = createLucideIcon("Linkedin", [
  ["path", { d: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z", key: "li-path" }],
  ["rect", { width: "4", height: "12", x: "2", y: "9", key: "li-rect" }],
  ["circle", { cx: "4", cy: "4", r: "2", key: "li-circle" }],
]);

export const TiktokIcon = createLucideIcon("Tiktok", [
  ["path", { d: "M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5", key: "tt-path" }],
]);

export const WhatsAppIcon = createLucideIcon("WhatsApp", [
  [
    "path",
    {
      d: "M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21",
      key: "wa-bubble",
    },
  ],
  [
    "path",
    {
      d: "M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1",
      key: "wa-phone",
    },
  ],
]);
