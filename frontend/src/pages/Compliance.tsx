import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { COLORS, Panel } from '../lib/theme';
import { Loader2, Download, FileText, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useAuthStore } from "../stores/useAuthStore";

export const Compliance = () => {
  const { user } = useAuthStore();
  const reportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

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

  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    toast.loading("Generating GRI Compliance Report...", { id: "gri-export" });
    try {
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save("EcoVision_GRI_Report.pdf");
      toast.success("GRI Report downloaded!", { id: "gri-export" });
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate report", { id: "gri-export" });
    } finally {
      setExporting(false);
    }
  };

  if (kpiLoading || trendLoading) {
    return <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Loader2 size={30} className="animate-spin" color={COLORS.sage} /></div>;
  }

  const activeKpi = kpiData || { totalEnergyKwh: 0, totalWasteKg: 0, totalWaterLiters: 0, totalCarbonKgCo2e: 0 };
  const reportDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Compliance & Reporting</h1>
          <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>Generate formal ESG reports aligned with Global Reporting Initiative (GRI) standards.</p>
        </div>
        <button 
          onClick={handleExportPDF}
          disabled={exporting}
          style={{ display: "flex", alignItems: "center", gap: 8, background: COLORS.sage, color: COLORS.bg, border: "none", padding: "10px 16px", borderRadius: 8, cursor: exporting ? "wait" : "pointer", fontWeight: 600 }}
        >
          {exporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
          <span>Generate GRI Report</span>
        </button>
      </div>

      <div style={{ display: "flex", gap: 18, marginTop: 10 }}>
        {/* On-screen preview container (styled to look like a document) */}
        <div style={{ flex: 1, background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 24, border: `1px solid ${COLORS.panelBorder}`, overflow: "auto" }}>
          
          <div ref={reportRef} style={{ background: "#ffffff", color: "#1a1a1a", padding: "40px 50px", maxWidth: 800, margin: "0 auto", fontFamily: "Arial, sans-serif" }}>
            
            <div style={{ borderBottom: "2px solid #2e7d32", paddingBottom: 20, marginBottom: 30 }}>
              <h1 style={{ fontSize: 28, margin: "0 0 10px 0", color: "#1a1a1a" }}>Sustainability Performance Report</h1>
              <p style={{ margin: 0, color: "#666", fontSize: 14 }}>Aligned with Global Reporting Initiative (GRI) Standards</p>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, fontSize: 13, color: "#444" }}>
                <div><strong>Organization:</strong> {user?.campus?.name || "EcoVision Campus"}</div>
                <div><strong>Report Date:</strong> {reportDate}</div>
              </div>
            </div>

            <div style={{ marginBottom: 30 }}>
              <h2 style={{ fontSize: 18, color: "#2e7d32", borderBottom: "1px solid #ccc", paddingBottom: 8, marginBottom: 16 }}>Executive Summary</h2>
              <p style={{ fontSize: 14, lineHeight: 1.6, color: "#333" }}>
                This report outlines the environmental performance metrics for {user?.campus?.name || "the campus"} over the current reporting period. The data provided encompasses energy consumption, water usage, waste generation, and the resulting greenhouse gas (GHG) emissions. All metrics are aggregated directly from primary telemetry and manual facility logs.
              </p>
            </div>

            <div style={{ marginBottom: 30 }}>
              <h2 style={{ fontSize: 18, color: "#2e7d32", borderBottom: "1px solid #ccc", paddingBottom: 8, marginBottom: 16 }}>GRI 302: Energy</h2>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <tbody>
                  <tr>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", width: "70%" }}><strong>302-1</strong> Total Energy Consumption within the organization</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", textAlign: "right" }}>{Math.round(activeKpi.totalEnergyKwh).toLocaleString()} kWh</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ marginBottom: 30 }}>
              <h2 style={{ fontSize: 18, color: "#2e7d32", borderBottom: "1px solid #ccc", paddingBottom: 8, marginBottom: 16 }}>GRI 303: Water and Effluents</h2>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <tbody>
                  <tr>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", width: "70%" }}><strong>303-3</strong> Water Withdrawal (Total)</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", textAlign: "right" }}>{Math.round(activeKpi.totalWaterLiters).toLocaleString()} Liters</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ marginBottom: 30 }}>
              <h2 style={{ fontSize: 18, color: "#2e7d32", borderBottom: "1px solid #ccc", paddingBottom: 8, marginBottom: 16 }}>GRI 305: Emissions</h2>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <tbody>
                  <tr>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", width: "70%" }}><strong>305-1, 305-2, 305-3</strong> Total GHG Emissions (Scope 1, 2, & 3 approximations)</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", textAlign: "right" }}>{Math.round(activeKpi.totalCarbonKgCo2e).toLocaleString()} kg CO₂e</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee" }}><em>— Energy proportion</em></td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", textAlign: "right" }}>{Math.round(activeKpi.totalEnergyKwh * 0.4).toLocaleString()} kg CO₂e</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee" }}><em>— Waste & Water proportion</em></td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", textAlign: "right" }}>{Math.round((activeKpi.totalWasteKg * 0.1) + (activeKpi.totalWaterLiters * 0.001)).toLocaleString()} kg CO₂e</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ marginBottom: 30 }}>
              <h2 style={{ fontSize: 18, color: "#2e7d32", borderBottom: "1px solid #ccc", paddingBottom: 8, marginBottom: 16 }}>GRI 306: Waste</h2>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <tbody>
                  <tr>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", width: "70%" }}><strong>306-3</strong> Waste Generated (Total weight)</td>
                    <td style={{ padding: "10px", borderBottom: "1px solid #eee", textAlign: "right" }}>{Math.round(activeKpi.totalWasteKg).toLocaleString()} kg</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 50, paddingTop: 20, borderTop: "1px solid #eee", fontSize: 11, color: "#888", textAlign: "center" }}>
              Report generated securely by EcoVision AI &copy; {new Date().getFullYear()}
            </div>
            
          </div>
        </div>

        <div style={{ width: 300, display: "flex", flexDirection: "column", gap: 16 }}>
          <Panel>
            <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 12px 0", display: "flex", alignItems: "center", gap: 8 }}>
              <FileText size={16} color={COLORS.sage} /> Included Modules
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {["GRI 302: Energy", "GRI 303: Water", "GRI 305: Emissions", "GRI 306: Waste"].map((mod) => (
                <div key={mod} style={{ display: "flex", alignItems: "center", gap: 8, color: COLORS.boneFaint, fontSize: 13 }}>
                  <CheckCircle2 size={14} color={COLORS.sage} /> {mod}
                </div>
              ))}
            </div>
          </Panel>
          <Panel>
            <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 8px 0" }}>Audit Trail</h3>
            <p style={{ color: COLORS.boneFaint, fontSize: 12, margin: 0, lineHeight: 1.5 }}>
              All metrics in this report are sourced immutably from the core database. Any manual entries logged via the platform are automatically tracked alongside IoT telemetry for total transparency.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
};
