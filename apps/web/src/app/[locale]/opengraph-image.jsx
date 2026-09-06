import { ImageResponse } from "next/og";

export const alt = "The Software Guys — real software, faster and smarter";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }) {
  const { locale } = await params;
  const arabic = locale === "ar";
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, color: "white", background: "#0b5cff", fontFamily: "sans-serif", direction: arabic ? "rtl" : "ltr" }}><div style={{ display: "flex", fontSize: 30, fontWeight: 800 }}>THE SOFTWARE GUYS</div><div style={{ display: "flex", flexDirection: "column" }}><div style={{ display: "flex", fontSize: 76, fontWeight: 800, letterSpacing: -3 }}>{arabic ? "فكرتك. برمجياتنا." : "Your idea. Our software."}</div><div style={{ display: "flex", marginTop: 24, fontSize: 30, color: "#ffffa8" }}>{arabic ? "أسرع. أذكى. حقيقي." : "Faster. Smarter. Real."}</div></div></div>, size);
}
