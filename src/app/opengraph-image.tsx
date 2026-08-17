import { ImageResponse } from "next/og";

export const alt = "Pick Your Brain: live Q&A for team meetings";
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
          justifyContent: "space-between",
          background: "#1e1b4b",
          padding: "80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 96,
              height: 96,
              borderRadius: 24,
              background: "#4F46E5",
              color: "white",
              fontSize: 64,
              fontWeight: 700,
            }}
          >
            ?
          </div>
          <div style={{ display: "flex", color: "white", fontSize: 40, fontWeight: 600 }}>
            Pick Your Brain
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              color: "white",
              fontSize: 84,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
            }}
          >
            Turn boring all-hands
          </div>
          <div
            style={{
              display: "flex",
              color: "#fb923c",
              fontSize: 84,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
            }}
          >
            into a conversation.
          </div>
          <div style={{ display: "flex", marginTop: 28, color: "#c7d2fe", fontSize: 34 }}>
            Scan · Ask · React. Questions land live on the big screen. Free, no login.
          </div>
        </div>

        <div style={{ display: "flex", gap: 24 }}>
          {["👏", "❤️", "😂", "🔥", "🙌"].map((e) => (
            <div
              key={e}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 84,
                height: 84,
                borderRadius: 999,
                background: "rgba(255,255,255,0.08)",
                fontSize: 44,
              }}
            >
              {e}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
