const ARABIC_DIGITS = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};

const INVISIBLE_PHONE_MARKS = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\u061C\uFEFF]/g;
const UNICODE_DASHES = /[\u2010-\u2015\u2212]/g;
const PHONE_CHARS = /^\+?[\d\s().-]+$/;

export function toAsciiDigits(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_DIGITS[digit] || digit);
}

export function cleanPhone(value, maximum = 40) {
  if (typeof value !== "string") return "";
  return toAsciiDigits(value)
    .replace(INVISIBLE_PHONE_MARKS, "")
    .replace(UNICODE_DASHES, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maximum);
}

export function normalizePhone(value) {
  const cleaned = cleanPhone(value, 40);
  if (!cleaned) return null;
  const hasPlus = cleaned.startsWith("+");
  const digits = cleaned.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00") && digits.length > 8) {
    return `+${digits.slice(2)}`.slice(0, 40);
  }
  return `${hasPlus ? "+" : ""}${digits}`.slice(0, 40);
}

export function isValidPhone(value) {
  const cleaned = cleanPhone(value, 40);
  if (!cleaned || !PHONE_CHARS.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 18;
}
