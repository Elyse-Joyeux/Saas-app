import { ImageResponse } from "next/og";

export const alt = "Mentoro, a voice-first AI learning companion";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #050c30 0%, #0f1838 60%, #12235a 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40, fontWeight: 700 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "linear-gradient(135deg, #6b5bff, #00e3fd)",
            }}
          />
          Mentoro
        </div>
        <div style={{ marginTop: 48, fontSize: 72, fontWeight: 800, lineHeight: 1.1, maxWidth: 900 }}>
          Learn any subject by talking it through
        </div>
        <div style={{ marginTop: 24, fontSize: 30, color: "#94a3b8" }}>
          Build an AI learning companion with a voice. Join the waitlist.
        </div>
        <div
          style={{
            marginTop: 48,
            height: 8,
            width: 320,
            borderRadius: 8,
            background: "linear-gradient(90deg, #6b5bff, #00e3fd)",
          }}
        />
      </div>
    ),
    size,
  );
}
