import { useEffect, useState } from "react";
import { Zap, Droplet, Thermometer, Radio, Server } from "lucide-react";
import { COLORS, Panel } from '../lib/theme';

const Widget = ({ title, value, unit, icon: Icon, color }: any) => (
  <Panel style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12, borderTop: `2px solid ${color}` }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ color: COLORS.boneFaint, fontSize: 13, textTransform: "uppercase", letterSpacing: 0.5 }}>{title}</span>
      <Icon size={16} color={color} />
    </div>
    <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
      <span style={{ color: COLORS.bone, fontSize: 32, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 500 }}>
        {value || "---"}
      </span>
      <span style={{ color: COLORS.boneFaint, fontSize: 13 }}>{unit}</span>
    </div>
  </Panel>
);

export const Telemetry = () => {
  const [data, setData] = useState<{
    powerKw: string;
    waterFlowLpm: string;
    hvacLoadPct: string;
    activeSensors: number;
    timestamp: string;
  } | null>(null);

  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // In production this would be configurable
    const eventSource = new EventSource("http://localhost:8080/api/v1/telemetry/live");
    
    eventSource.onopen = () => setConnected(true);
    
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        setData(parsed);
      } catch (e) {
        console.error("Failed to parse telemetry event", e);
      }
    };
    
    eventSource.onerror = (e) => {
      console.error("EventSource failed:", e);
      setConnected(false);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Live Telemetry</h1>
          <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>Real-time IoT sensor streams from campus utilities.</p>
        </div>
        <div style={{
          display: "flex", alignItems: "center", gap: 8, padding: "8px 14px",
          background: "rgba(0,0,0,0.2)", borderRadius: 20, border: `1px solid ${COLORS.panelBorder}`
        }}>
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: connected ? COLORS.sage : COLORS.amber,
            boxShadow: `0 0 8px ${connected ? COLORS.sage : COLORS.amber}`,
            animation: connected ? "pulse 2s infinite" : "none"
          }} />
          <span style={{ color: connected ? COLORS.sage : COLORS.amber, fontSize: 12, fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace" }}>
            {connected ? "STREAM ACTIVE" : "CONNECTING..."}
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 }}>
        <Widget title="Grid Draw" value={data?.powerKw} unit="kW" icon={Zap} color={COLORS.sage} />
        <Widget title="Water Flow" value={data?.waterFlowLpm} unit="L/min" icon={Droplet} color="#4FA8C7" />
        <Widget title="HVAC Load" value={data?.hvacLoadPct} unit="%" icon={Thermometer} color={COLORS.amber} />
      </div>

      <Panel>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: 0 }}>Network Status</h3>
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: COLORS.boneFaint, fontSize: 12 }}>
            <Server size={14} /> Edge Gateway: Online
          </div>
        </div>
        
        <div style={{ display: "flex", alignItems: "center", gap: 24, padding: "16px 0", borderTop: `1px solid ${COLORS.panelBorder}` }}>
          <Radio size={24} color={COLORS.sage} />
          <div style={{ flex: 1 }}>
            <div style={{ color: COLORS.bone, fontSize: 14 }}>Active Sensors</div>
            <div style={{ color: COLORS.sage, fontSize: 24, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>{data?.activeSensors || 0}</div>
          </div>
          <div style={{ width: 1, height: 40, background: COLORS.panelBorder }} />
          <div style={{ flex: 2 }}>
            <div style={{ color: COLORS.bone, fontSize: 14 }}>Last Update</div>
            <div style={{ color: COLORS.boneFaint, fontSize: 13, fontFamily: "'IBM Plex Mono', monospace" }}>
              {data?.timestamp ? new Date(data.timestamp).toLocaleString() : "Waiting for signal..."}
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
};
