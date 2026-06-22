import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { COLORS, Panel } from "../lib/theme";
import { Loader2, Map as MapIcon, Info } from "lucide-react";

export const Heatmap = () => {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  const { data: heatmapData, isLoading } = useQuery({
    queryKey: ['campus-heatmap'],
    queryFn: async () => {
      const res = await api.get('/metrics/heatmap');
      return res.data;
    }
  });

  if (isLoading && !heatmapData) {
    return <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Loader2 size={30} className="animate-spin" color={COLORS.sage} /></div>;
  }

  const scores = heatmapData || {
    "North Campus": 85,
    "South Campus": 62,
    "Research Park": 45,
    "Medical Center": 92
  };

  const getZoneColor = (score: number) => {
    if (score >= 80) return "rgba(95, 191, 143, 0.7)"; // Sage
    if (score >= 60) return "rgba(232, 162, 75, 0.7)"; // Amber
    return "rgba(231, 76, 60, 0.7)"; // Red
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Campus Heatmap</h1>
          <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>Sustainability scores by zone.</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 18 }}>
        <Panel style={{ flex: 2, position: "relative", minHeight: 400, display: "flex", alignItems: "center", justifyContent: "center", background: "#1a2a22", border: `1px dashed ${COLORS.sage}` }}>
          <div style={{ position: "absolute", top: 20, left: 20, color: COLORS.boneFaint, display: "flex", alignItems: "center", gap: 8 }}>
            <MapIcon size={20} />
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>Isometric View (Simulated)</span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, justifyContent: "center", padding: 40 }}>
            {Object.entries(scores).map(([zone, score]: [string, any]) => (
              <div 
                key={zone}
                onMouseEnter={() => setHoveredZone(zone)}
                onMouseLeave={() => setHoveredZone(null)}
                style={{
                  width: 150, height: 100, 
                  background: getZoneColor(score),
                  border: hoveredZone === zone ? `2px solid ${COLORS.bone}` : "none",
                  borderRadius: 12,
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", transition: "transform 0.2s",
                  transform: hoveredZone === zone ? "scale(1.05) translateY(-5px)" : "scale(1)",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.5)"
                }}
              >
                <span style={{ color: "#fff", fontWeight: "bold", fontSize: 14 }}>{zone}</span>
                <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 12, marginTop: 4 }}>Score: {score}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
          <h3 style={{ margin: 0, color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 18 }}>Zone Insights</h3>
          {hoveredZone ? (
            <div>
              <p style={{ color: COLORS.bone, fontWeight: 600, margin: 0 }}>{hoveredZone}</p>
              <p style={{ color: COLORS.boneFaint, fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
                {scores[hoveredZone] >= 80 ? "This zone is highly efficient." : "This zone requires optimization to improve its sustainability score."}
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: COLORS.boneFaint }}>
              <Info size={16} />
              <span style={{ fontSize: 13 }}>Hover over a zone to see details.</span>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
};
