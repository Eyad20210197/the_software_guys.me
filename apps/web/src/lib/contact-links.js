const RAW_WHATSAPP =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201070465452";

export const STUDIO_WHATSAPP_NUMBER = RAW_WHATSAPP.replace(/\D/g, "") || "201070465452";
export const STUDIO_PHONE_TEL = `tel:+${STUDIO_WHATSAPP_NUMBER}`;
export const STUDIO_PHONE_DISPLAY =
  STUDIO_WHATSAPP_NUMBER === "201070465452"
    ? "+20 107 046 5452"
    : `+${STUDIO_WHATSAPP_NUMBER}`;

export function buildWhatsAppUrl({ locale = "en", topic = "", pathname = "" } = {}) {
  const isAr = locale === "ar";
  const cleanTopic = typeof topic === "string" ? topic.trim() : "";
  let message;

  if (cleanTopic) {
    message = isAr
      ? `مرحباً فريق The Software Guys، أريد الاستفسار عن: ${cleanTopic}`
      : `Hi The Software Guys, I'd like to ask about: ${cleanTopic}`;
  } else if (pathname && pathname.includes("/work/")) {
    const slug = pathname.split("/work/")[1]?.split("/")[0]?.replaceAll("-", " ") || "";
    message = isAr
      ? `مرحباً فريق The Software Guys، شاهدت مشروع (${slug}) وأريد نظاماً مشابهاً لعملي.`
      : `Hi The Software Guys, I saw your "${slug}" showcase and want to discuss something similar.`;
  } else {
    message = isAr
      ? "مرحباً فريق The Software Guys، لدي فكرة مشروع وأريد التحدث معكم."
      : "Hi The Software Guys, I have a project in mind and would like to chat.";
  }

  return `https://wa.me/${STUDIO_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
