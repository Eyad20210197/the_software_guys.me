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
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

const HEADER_ALIASES = {
  contactName: [
    "name",
    "full name",
    "fullname",
    "contact",
    "contact name",
    "contactname",
    "customer",
    "customer name",
    "lead",
    "lead name",
    "client",
    "client name",
    "الاسم",
    "الاسم الكامل",
    "اسم العميل",
    "العميل",
  ],
  phone: [
    "phone",
    "phone number",
    "phonenumber",
    "mobile",
    "mobile number",
    "tel",
    "telephone",
    "whatsapp",
    "number",
    "الهاتف",
    "رقم الهاتف",
    "الموبايل",
    "رقم الموبايل",
    "جوال",
    "رقم الجوال",
    "واتساب",
    "رقم الواتساب",
    "التليفون",
    "الرقم",
  ],
  email: [
    "email",
    "e-mail",
    "email address",
    "mail",
    "البريد",
    "البريد الإلكتروني",
    "البريد الالكتروني",
    "الايميل",
    "ايميل",
    "إيميل",
  ],
  company: [
    "company",
    "company name",
    "brand",
    "brand name",
    "business",
    "organization",
    "org",
    "الشركة",
    "اسم الشركة",
    "العلامة التجارية",
    "النشاط",
  ],
  recordType: [
    "type",
    "record type",
    "recordtype",
    "category",
    "kind",
    "lead or customer",
    "النوع",
    "التصنيف",
    "تصنيف",
  ],
  projectType: [
    "project type",
    "projecttype",
    "service",
    "interest",
    "project",
    "نوع المشروع",
    "الخدمة",
    "المشروع",
  ],
  summary: [
    "summary",
    "needs",
    "need",
    "what they want",
    "wants",
    "want",
    "notes",
    "note",
    "requirements",
    "requirement",
    "details",
    "description",
    "request",
    "المطلوب",
    "ماذا يريد",
    "احتياج العميل",
    "الاحتياج",
    "ملاحظات",
    "تفاصيل",
    "الوصف",
  ],
  timeline: [
    "timeline",
    "when",
    "start",
    "timeframe",
    "الإطار الزمني",
    "موعد البدء",
  ],
};

function normalizeHeader(value) {
  return String(value || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function resolveHeaderField(cell) {
  const normalized = normalizeHeader(cell);
  if (!normalized) return null;
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.includes(normalized)) return field;
  }
  return null;
}

function detectDelimiter(text) {
  const sampleLines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 5);
  const sample = sampleLines.join("\n");
  const counts = {
    "\t": (sample.match(/\t/g) || []).length,
    ";": (sample.match(/;/g) || []).length,
    ",": (sample.match(/,/g) || []).length,
  };
  if (counts["\t"] > 0 && counts["\t"] >= counts[","] && counts["\t"] >= counts[";"]) {
    return "\t";
  }
  if (counts[";"] > counts[","]) return ";";
  return ",";
}

export function parseDelimitedTable(rawText) {
  const text = String(rawText || "").replace(/^\uFEFF/, "");
  if (!text.trim()) return [];
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function mapRecordType(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (!value) return "";
  if (["customer", "client", "existing", "عميل", "عميل حالي"].includes(value)) {
    return "customer";
  }
  if (["lead", "prospect", "inquiry", "ليد", "عميل محتمل", "محتمل"].includes(value)) {
    return "lead";
  }
  return "";
}

function mapProjectType(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (!value) return "";
  if (["website", "web-app", "mobile-app", "ecommerce", "automation", "other"].includes(value)) {
    return value;
  }
  if (/mobile|ios|android|تطبيق|موبايل/.test(value)) return "mobile-app";
  if (/ecommerce|e-commerce|store|shop|متجر/.test(value)) return "ecommerce";
  if (/automation|erp|crm|pos|system|operations|نظام|إدارة|أتمتة/.test(value)) {
    return "automation";
  }
  if (/web.?app|portal|platform|منصة|تطبيق ويب/.test(value)) return "web-app";
  if (/website|site|landing|موقع/.test(value)) return "website";
  return "other";
}

function mapTimeline(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (!value) return "";
  if (["asap", "one-three-months", "three-six-months", "exploring"].includes(value)) {
    return value;
  }
  if (/asap|now|immediate|urgent|فوراً|أقرب/.test(value)) return "asap";
  if (/1.?3|month|شهر/.test(value)) return "one-three-months";
  if (/3.?6/.test(value)) return "three-six-months";
  if (/explor|later|استكشاف/.test(value)) return "exploring";
  return "";
}

export function validateParsedLead(row) {
  const issues = [];
  if (!row.contactName?.trim()) issues.push("name");
  if (!isValidPhone(row.phone)) issues.push("phone");
  if (row.email && !EMAIL_REGEX.test(row.email.trim().toLowerCase())) {
    issues.push("email");
  }
  return { valid: issues.length === 0, issues };
}

export function parseLeadsText(rawText) {
  const table = parseDelimitedTable(rawText);
  if (!table.length) return { hasHeader: false, rows: [] };

  const firstRow = table[0];
  const mappedHeaders = firstRow.map(resolveHeaderField);
  const headerMatches = mappedHeaders.filter(Boolean).length;
  const firstRowHasPhoneValue = firstRow.some((cell) => isValidPhone(cell));
  const hasHeader =
    headerMatches >= 2 ||
    (headerMatches === 1 && !firstRowHasPhoneValue && table.length > 1);

  const dataRows = hasHeader ? table.slice(1) : table;
  const rows = dataRows.map((cells, index) => {
    const item = {
      rowNumber: index + (hasHeader ? 2 : 1),
      contactName: "",
      phone: "",
      email: "",
      company: "",
      recordType: "",
      projectType: "",
      summary: "",
      timeline: "",
    };

    if (hasHeader) {
      mappedHeaders.forEach((field, colIndex) => {
        if (!field) return;
        const value = cells[colIndex] || "";
        if (!value) return;
        if (field === "recordType") item.recordType = mapRecordType(value);
        else if (field === "projectType") item.projectType = mapProjectType(value);
        else if (field === "timeline") item.timeline = mapTimeline(value);
        else if (field === "phone") item.phone = cleanPhone(value, 40);
        else if (field === "email") item.email = value.trim().toLowerCase().slice(0, 320);
        else item[field] = value.trim();
      });
    } else {
      item.contactName = (cells[0] || "").trim().slice(0, 120);
      item.phone = cleanPhone(cells[1] || "", 40);
      const col2 = (cells[2] || "").trim();
      const col3 = (cells[3] || "").trim();
      const col4 = (cells[4] || "").trim();
      if (col2 && col2.includes("@")) {
        item.email = col2.toLowerCase().slice(0, 320);
        item.company = col3.slice(0, 160);
        item.summary = col4.slice(0, 3000);
      } else {
        item.company = col2.slice(0, 160);
        if (col3 && col3.includes("@")) {
          item.email = col3.toLowerCase().slice(0, 320);
          item.summary = col4.slice(0, 3000);
        } else {
          item.summary = [col3, col4].filter(Boolean).join(" — ").slice(0, 3000);
        }
      }
    }

    const check = validateParsedLead(item);
    return {
      ...item,
      valid: check.valid,
      issues: check.issues,
    };
  });

  return { hasHeader, rows };
}

export function buildCsvTemplate(locale = "en") {
  if (locale === "ar") {
    return (
      "\uFEFF" +
      [
        "الاسم,رقم الهاتف,البريد الإلكتروني,الشركة,النوع,المطلوب",
        'أحمد حسن,01012345678,ahmed@example.com,النيل للتجارة,ليد,"يحتاج متجر إلكتروني وتطبيق موبايل"',
        'سارة علي,+201198765432,,عيادات الشفاء,عميل,"نظام حجوزات وإدارة مرضى"',
      ].join("\r\n")
    );
  }
  return (
    "\uFEFF" +
    [
      "Name,Phone,Email,Company,Type,What they want",
      'Ahmed Hassan,01012345678,ahmed@example.com,Nile Trading,lead,"Needs an online store and mobile ordering app"',
      'Sara Ali,+201198765432,,Al Shifa Clinics,customer,"Booking and patient management system"',
    ].join("\r\n")
  );
}
