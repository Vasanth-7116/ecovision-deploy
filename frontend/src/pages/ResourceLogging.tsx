import { useState } from "react";
import { Zap, Droplet, Loader2, Save, History, Plus } from "lucide-react";
import { COLORS, Panel } from '../lib/theme';
import { api } from "../api/client";
import toast from "react-hot-toast";

export const ResourceLogging = () => {
  const [vals, setVals] = useState<Record<string, string>>({
    powerKw: "",
    waterFlowLpm: "",
    hvacLoadPct: "",
    wasteKg: "0" // Kept for compatibility with endpoint, defaults to 0
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await api.post('/telemetry/ingest', {
        powerKw: parseFloat(vals.powerKw) || 0,
        waterFlowLpm: parseFloat(vals.waterFlowLpm) || 0,
        hvacLoadPct: parseFloat(vals.hvacLoadPct) || 0,
        wasteKg: parseFloat(vals.wasteKg) || 0,
        activeSensors: 1
      });
      toast.success("Resource data logged successfully!");
      setVals({ powerKw: "", waterFlowLpm: "", hvacLoadPct: "", wasteKg: "0" });
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to log resource data");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div>
        <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Resource Logging</h1>
        <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>Manually input daily consumption for Energy and Water metrics.</p>
      </div>

      <div style={{ display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
        
        {/* Main Input Form */}
        <Panel style={{ flex: 1, minWidth: 350 }}>
          <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: "0 0 20px 0", display: "flex", alignItems: "center", gap: 8 }}>
            <Plus size={16} color={COLORS.sage} /> Log New Reading
          </h3>
          
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <label style={{ color: COLORS.boneFaint, fontSize: 11, letterSpacing: 0.5, display: "flex", alignItems: "center", gap: 4, textTransform: "uppercase" }}>
                    <Zap size={12} /> Energy (kW)
                  </label>
                  {parseFloat(vals.powerKw) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
                </div>
                <input
                  type="number" step="0.01" placeholder="e.g. 500" value={vals.powerKw}
                  onChange={(e) => setVals({ ...vals, powerKw: e.target.value })}
                  style={{
                    width: "100%", background: "rgba(255,255,255,0.02)", border: `1px solid ${parseFloat(vals.powerKw) < 0 ? COLORS.amber : COLORS.panelBorder}`,
                    borderRadius: 8, padding: "12px", color: COLORS.bone, fontSize: 14,
                    fontFamily: "'IBM Plex Mono', monospace", boxSizing: "border-box", outline: "none",
                  }}
                />
              </div>
              
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <label style={{ color: COLORS.boneFaint, fontSize: 11, letterSpacing: 0.5, display: "flex", alignItems: "center", gap: 4, textTransform: "uppercase" }}>
                    <Droplet size={12} /> Water (LPM)
                  </label>
                  {parseFloat(vals.waterFlowLpm) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
                </div>
                <input
                  type="number" step="0.01" placeholder="e.g. 45.5" value={vals.waterFlowLpm}
                  onChange={(e) => setVals({ ...vals, waterFlowLpm: e.target.value })}
                  style={{
                    width: "100%", background: "rgba(255,255,255,0.02)", border: `1px solid ${parseFloat(vals.waterFlowLpm) < 0 ? COLORS.amber : COLORS.panelBorder}`,
                    borderRadius: 8, padding: "12px", color: COLORS.bone, fontSize: 14,
                    fontFamily: "'IBM Plex Mono', monospace", boxSizing: "border-box", outline: "none",
                  }}
                />
              </div>
              
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <label style={{ color: COLORS.boneFaint, fontSize: 11, letterSpacing: 0.5, display: "flex", alignItems: "center", gap: 4, textTransform: "uppercase" }}>
                    HVAC Load (%)
                  </label>
                  {parseFloat(vals.hvacLoadPct) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
                </div>
                <input
                  type="number" step="0.01" placeholder="e.g. 80.0" value={vals.hvacLoadPct}
                  onChange={(e) => setVals({ ...vals, hvacLoadPct: e.target.value })}
                  style={{
                    width: "100%", background: "rgba(255,255,255,0.02)", border: `1px solid ${parseFloat(vals.hvacLoadPct) < 0 ? COLORS.amber : COLORS.panelBorder}`,
                    borderRadius: 8, padding: "12px", color: COLORS.bone, fontSize: 14,
                    fontFamily: "'IBM Plex Mono', monospace", boxSizing: "border-box", outline: "none",
                  }}
                />
              </div>
            </div>

            <button 
              onClick={handleSubmit}
              disabled={loading || (!vals.powerKw && !vals.waterFlowLpm && !vals.hvacLoadPct) || parseFloat(vals.powerKw) < 0 || parseFloat(vals.waterFlowLpm) < 0 || parseFloat(vals.hvacLoadPct) < 0}
              style={{
                width: "100%", background: COLORS.sage, color: COLORS.bg,
                border: "none", borderRadius: 8, padding: "12px", fontSize: 14, fontWeight: 600,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8, 
                cursor: (loading || (!vals.powerKw && !vals.waterFlowLpm && !vals.hvacLoadPct) || parseFloat(vals.powerKw) < 0 || parseFloat(vals.waterFlowLpm) < 0 || parseFloat(vals.hvacLoadPct) < 0) ? "not-allowed" : "pointer",
                opacity: (loading || (!vals.powerKw && !vals.waterFlowLpm && !vals.hvacLoadPct) || parseFloat(vals.powerKw) < 0 || parseFloat(vals.waterFlowLpm) < 0 || parseFloat(vals.hvacLoadPct) < 0) ? 0.7 : 1, marginTop: 10
              }}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} 
              {loading ? "Saving..." : "Save Log Entry"}
            </button>
          </div>
        </Panel>

        {/* Guidance Panel */}
        <Panel style={{ flex: 1, minWidth: 300 }}>
          <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: "0 0 16px 0", display: "flex", alignItems: "center", gap: 8 }}>
            <History size={16} color={COLORS.boneFaint} /> Standard Logging Protocols
          </h3>
          {[
            { title: "Energy (kW)", body: "Enter the cumulative power usage for the day. This corresponds directly to electrical utility meters." },
            { title: "Water (LPM)", body: "Log the average Liters Per Minute if using digital flow sensors, or cumulative total for manual logging." },
            { title: "HVAC Load (%)", body: "Approximate the chiller/heater load percentage. Useful for contextual AI correlations." },
          ].map(({ title, body }, i) => (
            <div key={i} style={{ display: "flex", gap: 12, marginBottom: i !== 2 ? 18 : 0 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: COLORS.sage, marginTop: 6, flexShrink: 0 }} />
              <div>
                <div style={{ color: COLORS.bone, fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>{title}</div>
                <div style={{ color: COLORS.boneFaint, fontSize: 12.5, lineHeight: 1.5 }}>{body}</div>
              </div>
            </div>
          ))}
          
          <div style={{ padding: 12, background: "rgba(255,255,255,0.03)", borderRadius: 8, marginTop: 24, fontSize: 12, color: COLORS.boneFaint }}>
            <span style={{ color: COLORS.amber, fontWeight: 600 }}>Note:</span> All manual logs entered here are routed through the same ingestion pipeline as live IoT data, ensuring perfectly unified charts and reports.
          </div>
        </Panel>
      </div>
    </div>
  );
};
