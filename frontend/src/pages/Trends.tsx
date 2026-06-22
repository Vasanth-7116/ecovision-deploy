import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { COLORS, Panel } from '../lib/theme';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Loader2, Download, Activity } from "lucide-react";
import { exportToCSV } from "../utils/export";

export const Trends = () => {
  const [metricType, setMetricType] = useState<"emissions" | "energy" | "water" | "waste">("emissions");

  const { data: trendDataRaw, isLoading } = useQuery({
    queryKey: ['historical-trends'],
    queryFn: async () => {
      // Fetch 24 months for YoY comparison
      const res = await api.get('/metrics/trends?months=24');
      return res.data;
    }
  });

  const processMoMData = () => {
    if (!trendDataRaw || trendDataRaw.length === 0) return [];
    // Just take the last 12 months for MoM
    const recent = trendDataRaw.slice(-12);
    return recent.map((d: any) => ({
      month: new Date(d.metricDate).toLocaleString('default', { month: 'short', year: '2-digit' }),
      emissions: d.carbonKgCo2e / 1000,
      energy: d.energyKwh,
      water: d.waterLiters,
      waste: d.wasteKg,
      rawDate: d.metricDate
    }));
  };

  const processYoYData = () => {
    if (!trendDataRaw || trendDataRaw.length === 0) return [];
    
    // Group by month name (Jan, Feb, etc.)
    const currentYear = new Date().getFullYear();
    const lastYear = currentYear - 1;
    
    const monthMap: Record<string, any> = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    months.forEach(m => {
      monthMap[m] = { month: m, currentYearValue: 0, lastYearValue: 0 };
    });
    
    trendDataRaw.forEach((d: any) => {
      const date = new Date(d.metricDate);
      const m = date.toLocaleString('default', { month: 'short' });
      const y = date.getFullYear();
      
      let val = 0;
      if (metricType === "emissions") val = d.carbonKgCo2e / 1000;
      if (metricType === "energy") val = d.energyKwh;
      if (metricType === "water") val = d.waterLiters;
      if (metricType === "waste") val = d.wasteKg;

      if (y === currentYear) {
        monthMap[m].currentYearValue = val;
      } else if (y === lastYear) {
        monthMap[m].lastYearValue = val;
      }
    });

    return months.map(m => monthMap[m]);
  };

  const momData = processMoMData();
  const yoyData = processYoYData();

  const handleExport = () => {
    if (!momData || momData.length === 0) return;
    const exportData = momData.map((d: any) => ({
      Date: d.rawDate,
      "Emissions (tCO2e)": d.emissions,
      "Energy (kWh)": d.energy,
      "Water (L)": d.water,
      "Waste (kg)": d.waste
    }));
    exportToCSV(exportData, "EcoVision_Historical_Trends");
  };

  if (isLoading) {
    return <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Loader2 size={30} className="animate-spin" color={COLORS.sage} /></div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Historical Trends</h1>
          <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>Analyze Month-over-Month and Year-over-Year consumption metrics.</p>
        </div>
        <button 
          onClick={handleExport}
          style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(95,191,143,0.15)", color: COLORS.sage, border: `1px solid ${COLORS.sage}`, padding: "10px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}
        >
          <Download size={18} />
          <span>Export CSV</span>
        </button>
      </div>

      <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.05)", padding: 4, borderRadius: 8, width: "fit-content", marginBottom: 12 }}>
        {(["emissions", "energy", "water", "waste"] as const).map(tf => (
          <button
            key={tf}
            onClick={() => setMetricType(tf)}
            style={{
              background: metricType === tf ? COLORS.sage : "transparent",
              color: metricType === tf ? COLORS.bg : COLORS.boneFaint,
              border: "none", padding: "8px 16px", borderRadius: 6, cursor: "pointer",
              fontWeight: metricType === tf ? 600 : 500, fontSize: 12, transition: "all 0.2s", textTransform: "capitalize"
            }}
          >
            {tf}
          </button>
        ))}
      </div>

      {!momData || momData.length === 0 ? (
        <Panel style={{ textAlign: "center", padding: "40px 20px" }}>
          <Activity size={32} color={COLORS.sage} style={{ marginBottom: 16 }} />
          <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 18, margin: "0 0 8px 0" }}>No historical data found</h3>
          <p style={{ color: COLORS.boneFaint, margin: 0 }}>Start logging daily/monthly resources to see trends here.</p>
        </Panel>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Panel>
            <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: "0 0 16px 0" }}>Month-over-Month (Last 12 Months)</h3>
            <div style={{ height: 300, width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={momData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={COLORS.panelBorder} vertical={false} />
                  <XAxis dataKey="month" stroke={COLORS.boneFaint} fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke={COLORS.boneFaint} fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: COLORS.bg, border: `1px solid ${COLORS.panelBorder}`, borderRadius: 6, fontSize: 12, color: COLORS.bone }} />
                  <Line type="monotone" dataKey={metricType} stroke={COLORS.sage} strokeWidth={2} dot={{ fill: COLORS.bg, stroke: COLORS.sage, strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} name={metricType.charAt(0).toUpperCase() + metricType.slice(1)} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel>
            <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: "0 0 16px 0" }}>Year-over-Year Comparison</h3>
            <div style={{ height: 300, width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={yoyData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={COLORS.panelBorder} vertical={false} />
                  <XAxis dataKey="month" stroke={COLORS.boneFaint} fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke={COLORS.boneFaint} fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: COLORS.bg, border: `1px solid ${COLORS.panelBorder}`, borderRadius: 6, fontSize: 12, color: COLORS.bone }} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                  <Line type="monotone" dataKey="currentYearValue" stroke={COLORS.sage} strokeWidth={2} dot={{ fill: COLORS.bg, stroke: COLORS.sage, strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} name="Current Year" />
                  <Line type="monotone" dataKey="lastYearValue" stroke={COLORS.amber} strokeDasharray="5 5" strokeWidth={2} dot={{ fill: COLORS.bg, stroke: COLORS.amber, strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} name="Last Year" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
};
