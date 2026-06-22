import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { COLORS, Panel } from "../lib/theme";
import { Trophy, Medal, Flame, Award, Bell, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export const Leaderboard = () => {
  const [timeframe, setTimeframe] = useState<"monthly" | "yearly">("monthly");
  const [expandedZone, setExpandedZone] = useState<string | null>(null);

  const { data: leaderboardDataRaw, isLoading } = useQuery({
    queryKey: ['leaderboard', timeframe],
    queryFn: async () => {
      const res = await api.get(`/gamification/leaderboard?timeframe=${timeframe}`);
      return res.data;
    }
  });

  const leaderboardData = leaderboardDataRaw || [];

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy size={24} color="#F1C40F" />;
      case 2: return <Medal size={24} color="#BDC3C7" />;
      case 3: return <Medal size={24} color="#D35400" />;
      default: return <div style={{ width: 24, textAlign: "center", fontWeight: "bold", color: COLORS.boneFaint }}>{rank}</div>;
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Campus Leaderboard</h1>
          <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>Compete for the highest sustainability score.</p>
        </div>
        <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 8, display: "flex", padding: 4 }}>
          {(["monthly", "yearly"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTimeframe(t)}
              style={{
                background: timeframe === t ? COLORS.sage : "transparent",
                color: timeframe === t ? COLORS.bg : COLORS.boneFaint,
                border: "none", padding: "6px 16px", borderRadius: 6, cursor: "pointer",
                fontWeight: timeframe === t ? 600 : 400, transition: "all 0.2s", textTransform: "capitalize", fontSize: 13
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 18 }}>
        <Panel style={{ flex: 2 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 100px 120px 80px", padding: "0 16px 12px 16px", borderBottom: `1px solid ${COLORS.panelBorder}`, color: COLORS.boneFaint, fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>
              <div>Rank</div>
              <div>Campus Zone</div>
              <div style={{ textAlign: "right" }}>Score</div>
              <div style={{ textAlign: "right" }}>CO₂ Reduction</div>
              <div style={{ textAlign: "center" }}>Streak</div>
            </div>

          {isLoading ? (
            <div style={{ color: COLORS.boneFaint, padding: 20, textAlign: "center" }}>Loading live leaderboard...</div>
          ) : leaderboardData.length === 0 ? (
            <div style={{ color: COLORS.boneFaint, padding: 20, textAlign: "center" }}>No campus data available.</div>
          ) : (
            <AnimatePresence mode="popLayout">
              {leaderboardData.map((zone: any) => (
                <motion.div 
                  key={zone.name}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                  style={{ 
                    display: "flex", flexDirection: "column",
                    background: zone.rank === 1 ? "rgba(241, 196, 15, 0.05)" : "rgba(255,255,255,0.02)", 
                    borderRadius: 12, border: zone.rank === 1 ? "1px solid rgba(241, 196, 15, 0.3)" : `1px solid ${COLORS.panelBorder}`,
                    overflow: "hidden"
                  }}>
                  <div 
                    onClick={() => setExpandedZone(expandedZone === zone.name ? null : zone.name)}
                    style={{ 
                      display: "grid", gridTemplateColumns: "60px 1fr 100px 120px 80px 40px", alignItems: "center", 
                      padding: "16px", cursor: "pointer"
                    }}
                  >
                    <div>{getRankIcon(zone.rank)}</div>
                    <div style={{ color: COLORS.bone, fontWeight: 600, fontSize: 15 }}>{zone.name}</div>
                    <div style={{ color: COLORS.bone, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, fontSize: 16 }}>{zone.score}</div>
                    <div style={{ color: zone.reduction.startsWith("-") ? COLORS.sage : COLORS.amber, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>{zone.reduction}</div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, color: zone.streak > 0 ? "#E74C3C" : COLORS.boneFaint, fontWeight: "bold" }}>
                      {zone.streak > 0 ? <><Flame size={16} fill="#E74C3C" /> {zone.streak}</> : "-"}
                    </div>
                    <div style={{ display: "flex", justifyContent: "center" }}>
                      <motion.div animate={{ rotate: expandedZone === zone.name ? 180 : 0 }}>
                        <ChevronDown size={18} color={COLORS.boneFaint} />
                      </motion.div>
                    </div>
                  </div>
                  
                  <AnimatePresence>
                    {expandedZone === zone.name && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: "auto", opacity: 1 }} 
                        exit={{ height: 0, opacity: 0 }}
                        style={{ background: "rgba(0,0,0,0.2)", borderTop: `1px solid ${COLORS.panelBorder}` }}
                      >
                        <div style={{ padding: "16px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <span style={{ fontSize: 11, color: COLORS.boneFaint, textTransform: "uppercase" }}>Solar Efficiency</span>
                            <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: zone.breakdown.solar.startsWith("+") ? COLORS.sage : COLORS.amber, fontWeight: 600 }}>{zone.breakdown.solar} pts</span>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <span style={{ fontSize: 11, color: COLORS.boneFaint, textTransform: "uppercase" }}>Waste Diversion</span>
                            <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: zone.breakdown.waste.startsWith("+") ? COLORS.sage : COLORS.amber, fontWeight: 600 }}>{zone.breakdown.waste} pts</span>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <span style={{ fontSize: 11, color: COLORS.boneFaint, textTransform: "uppercase" }}>Water Conservation</span>
                            <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: zone.breakdown.water.startsWith("+") ? COLORS.sage : COLORS.amber, fontWeight: 600 }}>{zone.breakdown.water} pts</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
          </div>
        </Panel>

        <Panel style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16, background: "linear-gradient(145deg, #1A2A22, #0D1B14)" }}>
          <h3 style={{ margin: 0, color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Award color={COLORS.sage} /> Global Goals
          </h3>
          <p style={{ color: COLORS.boneFaint, fontSize: 13, lineHeight: 1.5, margin: 0 }}>
            Compete against other campuses and earn badges for reaching milestones. Top performing campus at the end of the year receives the <strong>President's Sustainability Award</strong>.
          </p>

          <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ background: "rgba(95, 191, 143, 0.1)", padding: 12, borderRadius: 8, border: `1px dashed ${COLORS.sage}` }}>
              <div style={{ color: COLORS.sage, fontWeight: 600, fontSize: 13, marginBottom: 4 }}>Current Campus Goal</div>
              <div style={{ color: COLORS.bone, fontSize: 14 }}>Reduce Scope 2 emissions by 15%</div>
              <div style={{ marginTop: 8, height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ width: "80%", height: "100%", background: COLORS.sage }}></div>
              </div>
              <div style={{ color: COLORS.boneFaint, fontSize: 11, marginTop: 4, textAlign: "right" }}>80% Achieved</div>
            </div>
            
            <div style={{ marginTop: 16 }}>
              <h4 style={{ margin: "0 0 12px 0", color: COLORS.bone, fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}>
                <Bell size={14} color={COLORS.amber} /> Recent Activity
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {leaderboardData && leaderboardData.length > 0 ? (
                  <>
                    <div style={{ display: "flex", gap: 10, fontSize: 12, alignItems: "center" }}>
                      <div style={{ background: "rgba(232,162,75,0.2)", color: COLORS.amber, padding: "4px 8px", borderRadius: 12, fontWeight: 600 }}>New Leader</div>
                      <div style={{ color: COLORS.boneFaint }}>
                        <span style={{ color: COLORS.bone }}>{leaderboardData.find((d: any) => d.rank === 1)?.name}</span> claimed the #1 spot!
                      </div>
                    </div>
                    {leaderboardData.some((d: any) => d.streak > 1) && (
                      <div style={{ display: "flex", gap: 10, fontSize: 12, alignItems: "center" }}>
                        <div style={{ background: "rgba(95,191,143,0.2)", color: COLORS.sage, padding: "4px 8px", borderRadius: 12, fontWeight: 600 }}>Streak</div>
                        <div style={{ color: COLORS.boneFaint }}>
                          {leaderboardData.filter((d: any) => d.streak > 1).sort((a: any, b: any) => b.streak - a.streak)[0].name} hit a <span style={{ color: COLORS.bone }}>{leaderboardData.filter((d: any) => d.streak > 1).sort((a: any, b: any) => b.streak - a.streak)[0].streak}-month reduction streak!</span>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div style={{ color: COLORS.boneFaint, fontSize: 12 }}>Waiting for new data...</div>
                )}
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};
