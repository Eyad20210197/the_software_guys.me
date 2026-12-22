import { ImageResponse } from "next/og";

export const alt = "The Software Guys — Your idea. Our software.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }) {
  const { locale } = await params;
  const arabic = locale === "ar";
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        color: "white",
        background: "linear-gradient(135deg, #0B5CFF 0%, #0638B5 100%)",
        fontFamily: "sans-serif",
        direction: arabic ? "rtl" : "ltr",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, fontWeight: 800, letterSpacing: -0.5 }}>
          THE SOFTWARE GUYS
        </div>
        <div
          style={{
            display: "flex",
            padding: "10px 22px",
            borderRadius: 999,
            background: "#FFFFA8",
            color: "#14171F",
            fontSize: 20,
            fontWeight: 800,
          }}
        >
          {arabic ? "استوديو برمجيات متكامل" : "Custom Software Studio"}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 82, fontWeight: 800, letterSpacing: -3, lineHeight: 0.96 }}>
          {arabic ? "فكرتك. برمجياتنا." : "Your idea. Our software."}
        </div>
        <div style={{ display: "flex", marginTop: 26, fontSize: 30, color: "#FFFFA8", fontWeight: 600 }}>
          {arabic
            ? "أسرع. أذكى. مبني لنمو أعمالك."
            : "Faster. Smarter. Built for growing businesses."}
        </div>
      </div>
    </div>,
    size,
  );
}
