import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const BG = "#0E1016";
const BARS = [
  { width: 124, color: "#2A6F97" },
  { width: 73, color: "#1F9A8A" },
  { width: 45, color: "#7FD67A" },
  { width: 101, color: "#C8F560" },
] as const;

export default function AppleIcon() {
  const barH = 22;
  const gap = 11;
  const x = 28;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          backgroundColor: BG,
          borderRadius: 40,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap,
            marginLeft: x,
          }}
        >
          {BARS.map((bar, i) => (
            <div
              key={i}
              style={{
                width: bar.width,
                height: barH,
                borderRadius: 11,
                backgroundColor: bar.color,
              }}
            />
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}