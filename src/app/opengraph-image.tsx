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
          backgroundColor: "#0E1016",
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
            color: "#E6E8EE",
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
            color: "#E6E8EE",
            lineHeight: 1.05,
          }}
        >
          ₹66,744/mo
        </p>
        <p
          style={{
            margin: 0,
            fontSize: 26,
            fontWeight: 400,
            lineHeight: 1.35,
            color: "#8A91A1",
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