import { headers } from "next/headers";
import { ImageResponse } from "next/og";
import { moduleParts } from "@/components/pass";
import { auth } from "@/lib/auth";
import { appTimeZone } from "@/lib/srs/day";
import { getStreak, getWeeklyReport } from "@/server/srs";

const W = 1080;
const H = 1350;

/**
 * Your week as a picture to share (1080×1350, the shape social feeds like): reviews, days
 * practised, share kept, streak and a bar per day. Yours only: it needs your session.
 */
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response("Sign in first", { status: 401 });
  const [r, streak] = await Promise.all([getWeeklyReport(session.user.id), getStreak(session.user.id)]);

  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: appTimeZone() });
  const range = `${fmt.format(r.from)} – ${fmt.format(r.days.at(-1)!.start)}`;
  const max = Math.max(1, ...r.days.map((d) => d.count));
  const stats: [string, string][] = [
    ["Reviews", String(r.reviews)],
    ["Days practised", `${r.daysPractised} of 7`],
    ["Kept", r.kept === null ? "–" : `${Math.round(r.kept * 100)}%`],
    ["Streak", `${streak.current} ${streak.current === 1 ? "day" : "days"}`],
  ];
  // A few stars, placed the same way every time.
  const stars = Array.from({ length: 70 }, (_, i) => {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    const y = Math.sin(i * 78.233) * 12345.6789;
    return { left: (x - Math.floor(x)) * W, top: (y - Math.floor(y)) * H * 0.55, size: i % 9 === 0 ? 4 : i % 3 === 0 ? 3 : 2 };
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: 80,
          color: "white",
          background: "linear-gradient(160deg, #0b1026 0%, #1d1a4f 55%, #3b2f8f 100%)",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {stars.map((s, i) => (
          <div
            key={i}
            style={{ position: "absolute", left: s.left, top: s.top, width: s.size, height: s.size, borderRadius: 99, background: "white", opacity: 0.6 }}
          />
        ))}
        <div style={{ display: "flex", fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>ztarz</div>
        <div style={{ display: "flex", marginTop: 90, fontSize: 34, opacity: 0.75 }}>My week · {range}</div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 120, fontWeight: 700, letterSpacing: -4 }}>
          {r.reviews} cards
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 50 }}>
          {stats.map(([label, value]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", width: "50%", marginBottom: 40 }}>
              <div style={{ display: "flex", fontSize: 26, letterSpacing: 2, textTransform: "uppercase", opacity: 0.7 }}>{label}</div>
              <div style={{ display: "flex", fontSize: 60, fontWeight: 600 }}>{value}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", height: 260, marginTop: "auto", gap: 22 }}>
          {r.days.map((d, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
              <div
                style={{
                  width: "100%",
                  height: d.count ? Math.max(16, (d.count / max) * 210) : 6,
                  borderRadius: 14,
                  background: d.count ? "white" : "rgba(255,255,255,0.25)",
                }}
              />
              <div style={{ display: "flex", marginTop: 14, fontSize: 26, opacity: 0.7 }}>{d.label}</div>
            </div>
          ))}
        </div>
        {r.weakest[0] && (
          <div style={{ display: "flex", marginTop: 40, fontSize: 28, opacity: 0.75 }}>
            Working on: {moduleParts(r.weakest[0].module).name}
          </div>
        )}
      </div>
    ),
    { width: W, height: H, headers: { "Cache-Control": "private, no-store" } },
  );
}
