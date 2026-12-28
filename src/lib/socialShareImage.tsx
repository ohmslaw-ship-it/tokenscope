import { ImageResponse } from "next/og";

export const socialShareAlt =
  "Tokenscope — See what your prompt really costs. Monthly LLM prompt cost, part by part.";

export const socialShareSize = { width: 1200, height: 630 };
export const socialShareContentType = "image/png";

const BG = "#0E1016";
const FG = "#E6E8EE";
const MUTED = "#8A91A1";
const CARD = "#161922";
const HAIR = "#262B38";
const SYS = "#2A6F97";
const EX = "#1F9A8A";
const USR = "#7FD67A";
const REP = "#C8F560";

const BAR_SEGMENTS = [
  { flex: 18, color: SYS },
  { flex: 22, color: EX },
  { flex: 9, color: USR },
  { flex: 51, color: REP },
] as const;

function OgLogoMark({ size }: { size: number }) {
  const barH = Math.round((size * 4) / 22);
  const gap = Math.round((size * 1.5) / 22);
  const widths = [20, 12, 7, 16].map((w) => Math.round((w * size) / 22));
  const colors = [SYS, EX, USR, REP];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap,
        width: size,
        height: size,
        justifyContent: "center",
      }}
    >
      {widths.map((w, i) => (
        <div
          key={i}
          style={{
            width: w,
            height: barH,
            borderRadius: Math.max(2, Math.round(barH / 2)),
            backgroundColor: colors[i],
          }}
        />
      ))}
    </div>
  );
}

export function SocialShareImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "72px",
          backgroundColor: BG,
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginBottom: 48,
          }}
        >
          <OgLogoMark size={44} />
          <span
            style={{
              fontSize: 40,
              fontWeight: 600,
              letterSpacing: "-0.03em",
              color: FG,
            }}
          >
            tokenscope
          </span>
        </div>

        <p
          style={{
            margin: 0,
            marginBottom: 40,
            fontSize: 64,
            fontWeight: 600,
            letterSpacing: "-0.04em",
            lineHeight: 1.05,
            color: FG,
            maxWidth: 1000,
          }}
        >
          See what your prompt really costs.
        </p>

        <div
          style={{
            display: "flex",
            width: 1040,
            height: 56,
            padding: 4,
            borderRadius: 16,
            border: `1px solid ${HAIR}`,
            backgroundColor: CARD,
            gap: 3,
          }}
        >
          {BAR_SEGMENTS.map((seg, i) => (
            <div
              key={i}
              style={{
                flex: seg.flex,
                height: "100%",
                borderRadius: 8,
                backgroundColor: seg.color,
              }}
            />
          ))}
        </div>

        <p
          style={{
            margin: 0,
            marginTop: 20,
            fontSize: 22,
            color: MUTED,
          }}
        >
          Monthly LLM prompt cost, part by part
        </p>
      </div>
    ),
    { ...socialShareSize },
  );
}