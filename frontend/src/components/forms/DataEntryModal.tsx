import { useState } from "react";
import { api } from "../../api/client";
import { COLORS } from "../../lib/theme";
import { X, Save, Loader2, UploadCloud } from "lucide-react";
import toast from "react-hot-toast";

interface DataEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const DataEntryModal = ({ isOpen, onClose, onSuccess }: DataEntryModalProps) => {
  const [powerKw, setPowerKw] = useState("");
  const [waterFlowLpm, setWaterFlowLpm] = useState("");
  const [hvacLoadPct, setHvacLoadPct] = useState("");
  const [wasteKg, setWasteKg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/telemetry/ingest', {
        powerKw: parseFloat(powerKw) || 0,
        waterFlowLpm: parseFloat(waterFlowLpm) || 0,
        hvacLoadPct: parseFloat(hvacLoadPct) || 0,
        wasteKg: parseFloat(wasteKg) || 0,
        activeSensors: 1
      });
      toast.success("Telemetry logged successfully");
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to log telemetry");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "rgba(0,0,0,0.8)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
    }}>
      <div style={{
        background: COLORS.bg, border: `1px solid ${COLORS.sage}`, borderRadius: 16,
        padding: 30, width: 400, position: "relative"
      }}>
        <button 
          onClick={onClose}
          style={{ position: "absolute", top: 20, right: 20, background: "none", border: "none", color: COLORS.boneFaint, cursor: "pointer" }}
        >
          <X size={20} />
        </button>

        <h2 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, marginTop: 0, marginBottom: 8, fontSize: 22 }}>Log a Reading</h2>
        <p style={{ color: COLORS.boneFaint, fontSize: 13, marginBottom: 24 }}>Enter manual telemetry sensor values.</p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.bone, fontSize: 13, fontWeight: 500 }}>Power (kW)</label>
              {parseFloat(powerKw) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input 
              type="number" 
              step="0.01"
              required
              value={powerKw}
              onChange={(e) => setPowerKw(e.target.value)}
              placeholder="e.g. 520.5"
              style={{ padding: "10px 14px", borderRadius: 8, background: "#1a2a22", border: `1px solid ${parseFloat(powerKw) < 0 ? COLORS.amber : "rgba(255,255,255,0.1)"}`, color: COLORS.bone, fontFamily: "'IBM Plex Mono', monospace" }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.bone, fontSize: 13, fontWeight: 500 }}>Water Flow (LPM)</label>
              {parseFloat(waterFlowLpm) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input 
              type="number" 
              step="0.01"
              required
              value={waterFlowLpm}
              onChange={(e) => setWaterFlowLpm(e.target.value)}
              placeholder="e.g. 55.5"
              style={{ padding: "10px 14px", borderRadius: 8, background: "#1a2a22", border: `1px solid ${parseFloat(waterFlowLpm) < 0 ? COLORS.amber : "rgba(255,255,255,0.1)"}`, color: COLORS.bone, fontFamily: "'IBM Plex Mono', monospace" }}
            />
          </div>
          
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.bone, fontSize: 13, fontWeight: 500 }}>HVAC Load (%)</label>
              {parseFloat(hvacLoadPct) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input 
              type="number" 
              step="0.01"
              required
              max="100"
              value={hvacLoadPct}
              onChange={(e) => setHvacLoadPct(e.target.value)}
              placeholder="e.g. 85.0"
              style={{ padding: "10px 14px", borderRadius: 8, background: "#1a2a22", border: `1px solid ${parseFloat(hvacLoadPct) < 0 ? COLORS.amber : "rgba(255,255,255,0.1)"}`, color: COLORS.bone, fontFamily: "'IBM Plex Mono', monospace" }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.bone, fontSize: 13, fontWeight: 500 }}>Daily Waste (kg)</label>
              {parseFloat(wasteKg) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input 
              type="number" 
              step="0.01"
              required
              value={wasteKg}
              onChange={(e) => setWasteKg(e.target.value)}
              placeholder="e.g. 45.0"
              style={{ padding: "10px 14px", borderRadius: 8, background: "#1a2a22", border: `1px solid ${parseFloat(wasteKg) < 0 ? COLORS.amber : "rgba(255,255,255,0.1)"}`, color: COLORS.bone, fontFamily: "'IBM Plex Mono', monospace" }}
            />
          </div>

          <button 
            type="submit"
            disabled={submitting || parseFloat(powerKw) < 0 || parseFloat(waterFlowLpm) < 0 || parseFloat(wasteKg) < 0 || parseFloat(hvacLoadPct) < 0}
            style={{
              background: COLORS.sage, color: COLORS.bg, border: "none", borderRadius: 8,
              padding: "12px", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              cursor: submitting ? "not-allowed" : "pointer", marginTop: 8, opacity: submitting ? 0.7 : 1
            }}>
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save Reading
          </button>
        </form>
      </div>
    </div>
  );
};
