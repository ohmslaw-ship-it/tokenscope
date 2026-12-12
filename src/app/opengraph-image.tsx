import { ImageResponse } from "next/og";

export const alt =
  "Tokenscope — monthly LLM prompt cost at 5,000 requests per day";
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
          padding: "72px 80px",
          backgroundColor: "#F7F8FA",
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <h1
          style={{
            margin: 0,
            marginBottom: 28,
            fontSize: 28,
            fontWeight: 600,
            letterSpacing: "-0.02em",
            color: "#0D0F14",
          }}
        >
          Tokenscope
        </h1>
        <p
          style={{
            margin: 0,
            marginBottom: 20,
            fontSize: 96,
            fontWeight: 600,
            letterSpacing: "-0.04em",
            color: "#0D0F14",
            lineHeight: 1.05,
          }}
        >
          ₹67,276/mo
        </p>
        <p
          style={{
            margin: 0,
            fontSize: 26,
            fontWeight: 400,
            lineHeight: 1.35,
            color: "#5B6270",
            maxWidth: 820,
          }}
        >
          What one support-bot prompt costs at 5,000 requests a day.
        </p>
      </div>
    ),
    { ...size },
  );
}