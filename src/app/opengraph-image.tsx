import { ImageResponse } from "next/og";

export const alt = "Jobify: find remote work that fits your skills";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f5f3ee",
        color: "#000",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: 1080,
          height: 510,
          padding: 54,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          border: "8px solid #000",
          background: "#fff",
          boxShadow: "16px 16px 0 #c4f04d",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              border: "5px solid #000",
              background: "#c4f04d",
              fontSize: 32,
              fontWeight: 900,
            }}
          >
            &lt;/&gt; JOBIFY
          </div>
          <div
            style={{
              padding: "10px 16px",
              border: "4px solid #000",
              background: "#7a4dff",
              color: "#fff",
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            REMOTE WORK, FITTED
          </div>
        </div>
        <div
          style={{
            maxWidth: 910,
            fontSize: 76,
            lineHeight: 0.98,
            fontWeight: 900,
          }}
        >
          Find work that fits your skills.
        </div>
        <div
          style={{
            width: 760,
            padding: "16px 20px",
            border: "4px solid #000",
            background: "#ff7a9c",
            fontFamily: "monospace",
            fontSize: 24,
          }}
        >
          See what matches. Learn what comes next.
        </div>
      </div>
    </div>,
    size,
  );
}
