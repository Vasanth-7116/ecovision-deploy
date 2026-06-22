import { useState, useRef } from "react";
import { Plus, Sparkles, Zap, Car, Trash2, Droplet, Loader2, SlidersHorizontal, Download, Users } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { motion } from "motion/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { COLORS, Panel } from '../lib/theme';
import toast from "react-hot-toast";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { DataEntryModal } from "../components/forms/DataEntryModal";
import { useAuthStore } from "../stores/useAuthStore";
import { exportToCSV } from "../utils/export";

export const Dashboard = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const dashboardRef = useRef<HTMLDivElement>(null);
  const [solarPct, setSolarPct] = useState(0);
  const [fleetPct, setFleetPct] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [timeframe, setTimeframe] = useState<"1W" | "1M" | "6M" | "1Y">("6M");

  const { data: gamificationData } = useQuery({
    queryKey: ['gamification-profile'],
    queryFn: async () => {
      const res = await api.get('/gamification/profile');
      return res.data;
    }
  });

  const { data: insightData, isLoading: insightLoading } = useQuery({
    queryKey: ['dashboard-insight'],
    queryFn: async () => {
      const res = await api.get('/ai/action/insight');
      return res.data;
    },
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes
  });

  const handleDispatchAction = async () => {
    try {
      await api.post('/ai/action/dispatch', {
        actionType: insightData?.actionType || "System Audit",
        target: insightData?.target || "IoT Gateway",
        urgency: "high",
        details: insightData?.insight || "System flagged anomaly."
      });
      toast.success("Maintenance ticket dispatched successfully!");
    } catch (e) {
      toast.error("Failed to dispatch action");
    }
  };

  const handleExportPDF = async () => {
    if (!dashboardRef.current) return;
    setExporting(true);
    toast.loading("Generating ESG Report...", { id: "pdf-export" });
    try {
      const canvas = await html2canvas(dashboardRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save("EcoVision_ESG_Report.pdf");
      toast.success("Report downloaded!", { id: "pdf-export" });
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate report", { id: "pdf-export" });
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = () => {
    if (!trendDataRaw || trendDataRaw.length === 0) {
      toast.error("No data available to export");
      return;
    }
    const exportData = trendDataRaw.map((d: any) => ({
      Date: d.metricDate,
      "Emissions (tCO2e)": d.carbonKgCo2e / 1000,
      "Energy (kWh)": d.energyKwh,
      "Water (L)": d.waterLiters,
      "Waste (kg)": d.wasteKg
    }));
    exportToCSV(exportData, "EcoVision_Dashboard_Data");
    toast.success("CSV downloaded!");
  };

  const { data: kpiData, isLoading: kpiLoading } = useQuery({
    queryKey: ['dashboard-kpis'],
    queryFn: async () => {
      const res = await api.get('/metrics/dashboard');
      return res.data;
    }
  });

  const { data: trendDataRaw, isLoading: trendLoading } = useQuery({
    queryKey: ['dashboard-trends'],
    queryFn: async () => {
      const res = await api.get('/metrics/trends');
      return res.data;
    }
  });

  const { data: projDataRaw, isLoading: projLoading } = useQuery({
    queryKey: ['dashboard-projections', solarPct, fleetPct],
    queryFn: async () => {
      const res = await api.get(`/metrics/projections?months=6&solarPct=${solarPct}&fleetPct=${fleetPct}`);
      return res.data;
    }
  });

  const { data: peerData, isLoading: peerLoading } = useQuery({
    queryKey: ['dashboard-peer-comparison'],
    queryFn: async () => {
      const res = await api.get('/metrics/peer-comparison?periodDays=30');
      return res.data;
    }
  });

  const activeKpi = kpiData || { totalEnergyKwh: 0, totalWasteKg: 0, totalWaterLiters: 0, totalCarbonKgCo2e: 0 };
  const hasData = activeKpi.totalEnergyKwh > 0 || activeKpi.totalWaterLiters > 0;

  const historicalData = trendDataRaw && trendDataRaw.length > 0 ? trendDataRaw.map((d: any) => ({
    month: new Date(d.metricDate).toLocaleString('default', { month: 'short' }),
    tCO2e: d.carbonKgCo2e / 1000
  })) : [];

  const projectedData = projDataRaw && projDataRaw.length > 0 ? projDataRaw.map((d: any) => ({
    month: new Date(d.metricDate).toLocaleString('default', { month: 'short' }),
    tCO2eProjected: d.carbonKgCo2e / 1000
  })) : [];

  if (historicalData.length > 0 && projectedData.length > 0) {
    const lastPoint = historicalData[historicalData.length - 1];
    projectedData.unshift({ month: lastPoint.month, tCO2eProjected: lastPoint.tCO2e });
  }

  const combinedData = [...historicalData, ...projectedData.slice(1)];

  const totalEmissions = activeKpi.totalEnergyKwh * 0.4 + activeKpi.totalWasteKg * 0.1 + activeKpi.totalWaterLiters * 0.001;

  const slices = [
    { name: "Electricity", value: Math.round((activeKpi.totalEnergyKwh * 0.4 / totalEmissions) * 100) || 45, color: COLORS.sage, Icon: Zap },
    { name: "Transport", value: 30, color: "#7FA8C9", Icon: Car },
    { name: "Waste", value: Math.round((activeKpi.totalWasteKg * 0.1 / totalEmissions) * 100) || 15, color: COLORS.amber, Icon: Trash2 },
    { name: "Water", value: Math.round((activeKpi.totalWaterLiters * 0.001 / totalEmissions) * 100) || 10, color: "#4FA8C7", Icon: Droplet },
  ];

  if ((kpiLoading || trendLoading) && !kpiData) {
    return <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Loader2 size={30} className="animate-spin" color={COLORS.sage} /></div>;
  }

  return (
    <div ref={dashboardRef} style={{ display: "flex", flexDirection: "column", gap: 18, background: COLORS.bg, paddingBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>
            {window.location.pathname.includes('/carbon') ? 'Carbon Footprint' : 'Campus Dashboard'}
          </h1>
          <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>
            {window.location.pathname.includes('/carbon') 
              ? 'Calculate, track, and forecast your campus emissions.'
              : 'Overview of your campus sustainability metrics.'}
          </p>
          
          {gamificationData && (
            <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
              <div style={{ background: "rgba(232, 162, 75, 0.15)", padding: "4px 10px", borderRadius: 20, color: COLORS.amber, fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                🏆 {gamificationData.rank} ({gamificationData.score} pts)
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {gamificationData.badges.map((b: any) => (
                  <div key={b.id} title={b.description} style={{ background: "rgba(255,255,255,0.05)", padding: "4px", borderRadius: "50%", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", cursor: "help" }}>
                    {b.icon === 'sun' ? '☀️' : b.icon === 'droplet' ? '💧' : '♻️'}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button
            onClick={() => setIsEntryModalOpen(true)}
            style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: COLORS.bone, padding: "10px 16px", borderRadius: 8, cursor: "pointer", transition: "all 0.2s" }}
            onMouseOver={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}
            onMouseOut={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
          >
            <Plus size={18} /> <span style={{ fontWeight: 500 }}>Log Data</span>
          </button>
          
          <button 
            onClick={handleExportCSV}
            style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(95,191,143,0.15)", color: COLORS.sage, border: `1px solid ${COLORS.sage}`, padding: "10px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}
          >
            <Download size={18} />
            <span>CSV</span>
          </button>

          <button 
            onClick={handleExportPDF}
            disabled={exporting}
            style={{ display: "flex", alignItems: "center", gap: 8, background: COLORS.sage, color: COLORS.bg, border: "none", padding: "10px 16px", borderRadius: 8, cursor: exporting ? "wait" : "pointer", fontWeight: 600 }}
          >
            {exporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
            <span>PDF</span>
          </button>
        </div>
      </div>
      
      <DataEntryModal 
        isOpen={isEntryModalOpen} 
        onClose={() => setIsEntryModalOpen(false)} 
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-trends'] });
        }}
      />

      {(() => {
        if (!user?.campus?.settings?.regulatoryLimits || !hasData) return null;
        const limits = user.campus.settings.regulatoryLimits;
        const warnings = [];
        
        if (limits.maxCarbonKgCo2e && activeKpi.totalCarbonKgCo2e >= limits.maxCarbonKgCo2e * 0.9) warnings.push("CO₂ Emissions");
        if (limits.maxEnergyKwh && activeKpi.totalEnergyKwh >= limits.maxEnergyKwh * 0.9) warnings.push("Energy Consumption");
        if (limits.maxWaterLiters && activeKpi.totalWaterLiters >= limits.maxWaterLiters * 0.9) warnings.push("Water Usage");
        if (limits.maxWasteKg && activeKpi.totalWasteKg >= limits.maxWasteKg * 0.9) warnings.push("Waste Generation");

        if (warnings.length === 0) return null;

        return (
          <div style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.5)", borderRadius: 8, padding: "16px 20px", display: "flex", alignItems: "flex-start", gap: 12, marginTop: 4 }}>
            <div style={{ color: "#ef4444", marginTop: 2 }}>⚠️</div>
            <div>
              <h4 style={{ color: "#ef4444", margin: "0 0 4px 0", fontSize: 14, fontWeight: 600 }}>Regulatory Threshold Alert</h4>
              <p style={{ color: COLORS.boneFaint, margin: 0, fontSize: 13 }}>
                Your campus is approaching or has exceeded the annual regulatory limit for: <strong style={{ color: COLORS.bone }}>{warnings.join(', ')}</strong>. Please review immediately to avoid compliance penalties.
              </p>
            </div>
          </div>
        );
      })()}

      <div style={{ display: "flex", gap: 18, flexDirection: "column" }}>
        {user?.campus?.settings?.targets && (user.campus.settings.targets.co2TargetKg || user.campus.settings.targets.wasteTargetKg) && (
          <div style={{ display: "flex", gap: 18 }}>
            {user.campus.settings.targets.co2TargetKg && (
              <Panel style={{ flex: 1 }}>
                <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 12px 0" }}>CO₂ Reduction Goal</h3>
                <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 6, height: 12, overflow: "hidden", marginBottom: 8 }}>
                  <div style={{ height: "100%", width: `${Math.min((activeKpi.totalCarbonKgCo2e / user.campus.settings.targets.co2TargetKg) * 100, 100)}%`, background: COLORS.sage, transition: "width 0.5s ease" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: COLORS.sage, fontWeight: 600 }}>{Math.round(activeKpi.totalCarbonKgCo2e).toLocaleString()} kg used</span>
                  <span style={{ color: COLORS.boneFaint }}>{user.campus.settings.targets.co2TargetKg.toLocaleString()} kg target</span>
                </div>
              </Panel>
            )}
            {user.campus.settings.targets.wasteTargetKg && (
              <Panel style={{ flex: 1 }}>
                <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 12px 0" }}>Waste Reduction Goal</h3>
                <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 6, height: 12, overflow: "hidden", marginBottom: 8 }}>
                  <div style={{ height: "100%", width: `${Math.min((activeKpi.totalWasteKg / user.campus.settings.targets.wasteTargetKg) * 100, 100)}%`, background: COLORS.amber, transition: "width 0.5s ease" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: COLORS.amber, fontWeight: 600 }}>{Math.round(activeKpi.totalWasteKg).toLocaleString()} kg generated</span>
                  <span style={{ color: COLORS.boneFaint }}>{user.campus.settings.targets.wasteTargetKg.toLocaleString()} kg target</span>
                </div>
              </Panel>
            )}
          </div>
        )}

        <Panel>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
            <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 17, margin: 0 }}>Latest Report & AI Forecast</h3>
            <span style={{ color: COLORS.boneFaint, fontSize: 11, letterSpacing: 0.5 }}>tCO2e BREAKDOWN & TREND</span>
          </div>
          
          {!hasData ? (
            <div style={{ padding: "40px 20px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <div style={{ background: "rgba(255,255,255,0.05)", width: 64, height: 64, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Sparkles size={24} color={COLORS.sage} /> 
              </div>
              <div>
                <h4 style={{ color: COLORS.bone, fontSize: 16, margin: "0 0 8px 0" }}>No data available yet!</h4>
                <p style={{ color: COLORS.boneFaint, margin: 0, fontSize: 14, maxWidth: 350 }}>
                  Log your first carbon report to generate personalized AI insights and ESG projections for your campus.
                </p>
              </div>
              <button onClick={() => setIsEntryModalOpen(true)} style={{ background: COLORS.sage, color: COLORS.bg, border: "none", padding: "10px 20px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 14, marginTop: 10 }}>
                Log First Report
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 32, alignItems: "center", flexWrap: "wrap" }}>
              {/* Pie Chart */}
              <div style={{ display: "flex", alignItems: "center", gap: 24, minWidth: 300 }}>
                <div style={{ width: 180, height: 180 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={slices} dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={3} stroke="none">
                        {slices.map((s, i) => <Cell key={i} fill={s.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: COLORS.bg, border: `1px solid ${COLORS.panelBorder}`, borderRadius: 6, fontSize: 12, color: COLORS.bone }} itemStyle={{ color: COLORS.bone }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                  {slices.map(({ name, value, color, Icon }) => (
                    <div key={name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Icon size={14} color={color} />
                      <span style={{ color: COLORS.boneFaint, fontSize: 13, flex: 1 }}>{name}</span>
                      <span style={{ color: COLORS.bone, fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, fontWeight: 600 }}>{value}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ width: 1, height: 160, background: COLORS.panelBorder }} />

              {/* Historical + Projected Trend Line Chart */}
              <div style={{ flex: 1, minWidth: 300, height: 180, position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.05)", padding: 4, borderRadius: 6 }}>
                    {(["1W", "1M", "6M", "1Y"] as const).map(tf => (
                      <button
                        key={tf}
                        onClick={() => setTimeframe(tf)}
                        style={{
                          background: timeframe === tf ? COLORS.sage : "transparent",
                          color: timeframe === tf ? COLORS.bg : COLORS.boneFaint,
                          border: "none", padding: "4px 8px", borderRadius: 4, cursor: "pointer",
                          fontWeight: timeframe === tf ? 600 : 400, fontSize: 10, transition: "all 0.2s"
                        }}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                  {timeframe === "6M" && <span style={{ color: COLORS.amber, fontSize: 11, letterSpacing: 0.5, textTransform: "uppercase" }}>AI Forecast</span>}
                </div>
                {projLoading && <div style={{ position: "absolute", top: 10, right: 10 }}><Loader2 size={14} className="animate-spin" color={COLORS.amber} /></div>}
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={combinedData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.panelBorder} vertical={false} />
                    <XAxis dataKey="month" stroke={COLORS.boneFaint} fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke={COLORS.boneFaint} fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ background: COLORS.bg, border: `1px solid ${COLORS.panelBorder}`, borderRadius: 6, fontSize: 12, color: COLORS.bone }} 
                      itemStyle={{ color: COLORS.sage }}
                    />
                    <Line type="monotone" dataKey="tCO2e" stroke={COLORS.sage} strokeWidth={2} dot={{ fill: COLORS.bg, stroke: COLORS.sage, strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} name="Actual" />
                    <Line type="monotone" dataKey="tCO2eProjected" stroke={COLORS.amber} strokeDasharray="5 5" strokeWidth={2} dot={{ fill: COLORS.bg, stroke: COLORS.amber, strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} name="Projected" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </Panel>

        <Panel>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <Users size={16} color={COLORS.sage} />
            <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: 0 }}>Peer Comparison (30 Days)</h3>
          </div>
          {peerLoading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: 20 }}><Loader2 size={20} className="animate-spin" color={COLORS.sage} /></div>
          ) : !peerData?.hasData ? (
            <div style={{ color: COLORS.boneFaint, fontSize: 13, padding: 10 }}>Not enough data from other campuses to compare yet.</div>
          ) : (
            <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200, background: "rgba(255,255,255,0.02)", padding: 16, borderRadius: 8, border: `1px solid ${COLORS.panelBorder}` }}>
                <div style={{ color: COLORS.boneFaint, fontSize: 12, marginBottom: 8 }}>Carbon Emissions</div>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 10, color: COLORS.boneFaint, marginBottom: 2 }}>Your Campus</div>
                    <div style={{ color: COLORS.bone, fontSize: 18, fontFamily: "'IBM Plex Mono', monospace" }}>{Math.round(activeKpi.totalCarbonKgCo2e).toLocaleString()} <span style={{ fontSize: 12, color: COLORS.boneFaint }}>kg</span></div>
                  </div>
                  <div style={{ width: 1, height: 30, background: COLORS.panelBorder }} />
                  <div>
                    <div style={{ fontSize: 10, color: COLORS.boneFaint, marginBottom: 2 }}>National Avg</div>
                    <div style={{ color: COLORS.bone, fontSize: 18, fontFamily: "'IBM Plex Mono', monospace" }}>{Math.round(peerData.avgCarbonKgCo2e).toLocaleString()} <span style={{ fontSize: 12, color: COLORS.boneFaint }}>kg</span></div>
                  </div>
                </div>
              </div>
              
              <div style={{ flex: 1, minWidth: 200, background: "rgba(255,255,255,0.02)", padding: 16, borderRadius: 8, border: `1px solid ${COLORS.panelBorder}` }}>
                <div style={{ color: COLORS.boneFaint, fontSize: 12, marginBottom: 8 }}>Energy Usage</div>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 10, color: COLORS.boneFaint, marginBottom: 2 }}>Your Campus</div>
                    <div style={{ color: COLORS.bone, fontSize: 18, fontFamily: "'IBM Plex Mono', monospace" }}>{Math.round(activeKpi.totalEnergyKwh).toLocaleString()} <span style={{ fontSize: 12, color: COLORS.boneFaint }}>kWh</span></div>
                  </div>
                  <div style={{ width: 1, height: 30, background: COLORS.panelBorder }} />
                  <div>
                    <div style={{ fontSize: 10, color: COLORS.boneFaint, marginBottom: 2 }}>National Avg</div>
                    <div style={{ color: COLORS.bone, fontSize: 18, fontFamily: "'IBM Plex Mono', monospace" }}>{Math.round(peerData.avgEnergyKwh).toLocaleString()} <span style={{ fontSize: 12, color: COLORS.boneFaint }}>kWh</span></div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Panel>

        <div style={{ display: "flex", gap: 18 }}>
          <Panel style={{ flex: 1.5, borderColor: "rgba(232,162,75,0.3)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
              <SlidersHorizontal size={15} color={COLORS.amber} />
              <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: 0 }}>"What-If" Scenario Modeler</h3>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: COLORS.boneFaint, fontSize: 12 }}>Transition to Solar Energy</span>
                  <span style={{ color: COLORS.amber, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>{solarPct}%</span>
                </div>
                <input 
                  type="range" min="0" max="100" value={solarPct} onChange={(e) => setSolarPct(Number(e.target.value))} 
                  style={{ width: "100%", accentColor: COLORS.amber, filter: solarPct > 0 ? "drop-shadow(0 0 4px rgba(232,162,75,0.5))" : "none" }} 
                />
              </div>
              
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: COLORS.boneFaint, fontSize: 12 }}>Fleet Electrification</span>
                  <span style={{ color: COLORS.amber, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>{fleetPct}%</span>
                </div>
                <input 
                  type="range" min="0" max="100" value={fleetPct} onChange={(e) => setFleetPct(Number(e.target.value))} 
                  style={{ width: "100%", accentColor: COLORS.amber, filter: fleetPct > 0 ? "drop-shadow(0 0 4px rgba(232,162,75,0.5))" : "none" }} 
                />
              </div>
            </div>

            {(solarPct > 0 || fleetPct > 0) && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} 
                style={{ marginTop: 24, padding: 12, background: "rgba(232,162,75,0.1)", borderRadius: 8, border: `1px dashed ${COLORS.amber}` }}
              >
                <div style={{ color: COLORS.amber, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8, fontWeight: 600 }}>Projected Annual Savings</div>
                {historicalData.length > 0 && projectedData.length > 0 ? (
                  <div style={{ display: "flex", gap: 16 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: COLORS.bone, fontSize: 18, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>
                        -{Math.round(historicalData[historicalData.length - 1].tCO2e - projectedData[projectedData.length - 1].tCO2eProjected) * 12} <span style={{ fontSize: 12, color: COLORS.boneFaint }}>tCO₂e</span>
                      </div>
                    </div>
                    <div style={{ width: 1, background: "rgba(232,162,75,0.3)" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ color: COLORS.sage, fontSize: 18, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>
                        ${(Math.round(historicalData[historicalData.length - 1].tCO2e - projectedData[projectedData.length - 1].tCO2eProjected) * 12 * 80).toLocaleString()} <span style={{ fontSize: 12, color: COLORS.boneFaint }}>est.</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ color: COLORS.boneFaint, fontSize: 12, lineHeight: 1.5 }}>
                    <span style={{ color: COLORS.amber, fontWeight: 600 }}>Not enough data.</span> Log more telemetry over time to generate personalized AI projections.
                  </div>
                )}
              </motion.div>
            )}
          </Panel>

          <Panel style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <Sparkles size={15} color={COLORS.amber} />
                <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: 0 }}>AI Insight</h3>
              </div>
              <p style={{ color: COLORS.boneFaint, fontSize: 12.5, lineHeight: 1.6, margin: 0, minHeight: 60 }}>
                {insightLoading ? "Analyzing telemetry..." : (insightData?.insight || "System operating normally.")}
              </p>
            </div>
            <button 
              onClick={handleDispatchAction}
              style={{
                marginTop: 16, background: "transparent", border: `1px solid ${COLORS.amber}`, color: COLORS.amber,
                padding: "8px 14px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer",
                fontFamily: "'IBM Plex Mono', monospace", alignSelf: "flex-start",
                transition: "all 0.2s"
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(232,162,75,0.1)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              Dispatch {insightData?.actionType || "Maintenance Ticket"}
            </button>
          </Panel>
        </div>
      </div>
    </div>
  );
};
