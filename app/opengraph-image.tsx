import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#17233a",
          color: "#f3f0e8",
          padding: "80px",
        }}
      >
        <div style={{ color: "#e08a1e", fontSize: 28, letterSpacing: 4 }}>HARBOR PINE</div>
        <div style={{ fontSize: 68, marginTop: 28, lineHeight: 1.05, maxWidth: 900 }}>Scope Change Impact Analysis</div>
        <div style={{ fontSize: 32, marginTop: 28, color: "#f8ead6" }}>Read the change before you approve it.</div>
      </div>
    ),
    size,
  );
}
