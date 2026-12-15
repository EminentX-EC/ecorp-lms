import { displayScore } from "@/lib/score";
import { ChartNoAxesCombined } from "lucide-react";

type Point = { number: number; score: number | null };
export function StudentTrend({
  lessons,
  averages,
}: {
  lessons: Point[];
  averages?: Record<string, number> | null;
}) {
  const points = lessons
    .filter((p) => p.score != null || averages?.[p.number] != null)
    .sort((a, b) => a.number - b.number);
  const series = [
    {
      label: "Điểm của bạn",
      color: "#1261da",
      values: points.map((p) => p.score),
    },
    {
      label: "TB lớp",
      color: "#008e85",
      values: points.map((p) => averages?.[p.number]),
    },
  ].filter((s) => s.values.some((v) => v != null));
  const width = Math.max(740, points.length * 60);
  const x = (i: number) =>
    points.length === 1
      ? width / 2
      : 42 + (i * (width - 66)) / (points.length - 1);
  const y = (v: number) => 123 - v * 11;
  return (
    <section className="card learner-trend">
      <div className="trend-head">
        <h2>
          <ChartNoAxesCombined size={20} />
          Kết quả học tập <small>/10</small>
        </h2>
        {series.map((s) => (
          <span key={s.label} style={{ color: s.color }}>
            ● {s.label}
          </span>
        ))}
      </div>
      {!series.length ? (
        <p>Biểu đồ sẽ hiện khi có điểm bài học được công bố.</p>
      ) : (
        <div
          className="trend-scroll"
          tabIndex={0}
          role="region"
          aria-label="Điểm theo bài học trên thang 10"
        >
          <svg
            viewBox={`0 0 ${width} 150`}
            style={{ minWidth: Math.max(570, points.length * 50) }}
            aria-hidden="true"
          >
            {[0, 2, 4, 6, 8, 10].map((v) => (
              <g key={v}>
                <text x="4" y={y(v) + 4}>
                  {v}
                </text>
                <path d={`M30 ${y(v)} H${width}`} stroke="#dce8fa" />
              </g>
            ))}
            {points.map((p, i) => (
              <text key={p.number} x={x(i)} y="144" textAnchor="middle">
                L{p.number}
              </text>
            ))}
            {series.map((s, k) => (
              <g key={s.label} stroke={s.color} strokeWidth="2.4" fill="white">
                {s.values.map((v, i) => {
                  if (v == null) return null;
                  const prev = s.values[i - 1];
                  return (
                    <g key={i}>
                      {prev != null &&
                        points[i - 1].number + 1 === points[i].number && (
                          <line
                            x1={x(i - 1)}
                            y1={y(prev)}
                            x2={x(i)}
                            y2={y(v)}
                            strokeDasharray={k ? "6 3" : undefined}
                          />
                        )}
                      <circle
                        cx={x(i)}
                        cy={y(v)}
                        r="4"
                        fill={k ? "white" : s.color}
                      >
                        <title>
                          {s.label} · L{points[i].number} ·{" "}
                          {displayScore(v)}/10
                        </title>
                      </circle>
                    </g>
                  );
                })}
              </g>
            ))}
          </svg>
          <table className="sr-only">
            <tbody>
              {points.map((p, i) => (
                <tr key={p.number}>
                  <th>L{p.number}</th>
                  {series.map((s) => (
                    <td key={s.label}>
                      {s.label}{" "}
                      {displayScore(s.values[i])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
