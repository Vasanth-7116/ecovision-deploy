import { useState, useEffect } from "react";
import { Bell, Moon, Globe, Database, Shield, Mail, Download, MapPin, Plus, Trash2, Loader2, Target, AlertTriangle } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api/client";
import { COLORS, Panel } from '../lib/theme';
import { useAuthStore } from '../stores/useAuthStore';
import { toast } from "react-hot-toast";

function Rocker({ on, onToggle, loading }: { on: boolean; onToggle: () => void; loading?: boolean }) {
  return (
    <button
      onClick={onToggle}
      disabled={loading}
      style={{
        width: 52, height: 28, borderRadius: 5, border: `1px solid ${COLORS.panelBorder}`,
        background: "#08120D", cursor: loading ? "not-allowed" : "pointer", position: "relative", padding: 2,
        boxShadow: "inset 0 1px 3px rgba(0,0,0,0.5)", opacity: loading ? 0.7 : 1
      }}
    >
      {loading ? (
        <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}>
          <Loader2 size={14} className="animate-spin" color={COLORS.sage} />
        </div>
      ) : (
        <div style={{
          width: 22, height: 22, borderRadius: 4,
          background: on ? COLORS.sage : "#3A4A42",
          transform: `translateX(${on ? 24 : 0}px)`,
          transition: "transform 0.18s ease, background 0.18s ease",
          boxShadow: on ? `0 0 8px ${COLORS.sage}66` : "none",
        }} />
      )}
    </button>
  );
}

function SettingsRow({ Icon, title, desc, control, style }: { Icon: any, title: string, desc: string, control: React.ReactNode, style?: any }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 16, padding: "18px 0",
      ...style
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: 8, background: COLORS.bg,
        border: `1px solid ${COLORS.panelBorder}`, display: "flex",
        alignItems: "center", justifyContent: "center", flexShrink: 0,
      }}>
        <Icon size={16} color={COLORS.sage} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ color: COLORS.bone, fontSize: 14, fontWeight: 500 }}>{title}</div>
        <div style={{ color: COLORS.boneFaint, fontSize: 12, marginTop: 2 }}>{desc}</div>
      </div>
      {control}
    </div>
  );
}

export const Settings = () => {
  const { user, fetchMe } = useAuthStore();

  const [toggles, setToggles] = useState<Record<string, boolean>>({
    notifications: user?.pushAlerts ?? true, 
    weeklyDigest: user?.weeklyDigest ?? false, 
    darkMode: user?.darkMode ?? true, 
    autoIndex: user?.autoIndex ?? true,
  });
  const [unit, setUnit] = useState(user?.measurementUnit ?? "metric");
  
  const [buildings, setBuildings] = useState<any[]>(user?.campus?.settings?.buildings ?? [
    { id: '1', name: "Science Block A" },
    { id: '2', name: "Student Union" },
  ]);
  const [newBuilding, setNewBuilding] = useState("");

  const [targets, setTargets] = useState({
    co2TargetKg: user?.campus?.settings?.targets?.co2TargetKg || "",
    wasteTargetKg: user?.campus?.settings?.targets?.wasteTargetKg || ""
  });

  const [regulatoryLimits, setRegulatoryLimits] = useState({
    maxCarbonKgCo2e: user?.campus?.settings?.regulatoryLimits?.maxCarbonKgCo2e || "",
    maxEnergyKwh: user?.campus?.settings?.regulatoryLimits?.maxEnergyKwh || "",
    maxWaterLiters: user?.campus?.settings?.regulatoryLimits?.maxWaterLiters || "",
    maxWasteKg: user?.campus?.settings?.regulatoryLimits?.maxWasteKg || ""
  });

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setToggles({
        notifications: user.pushAlerts ?? true,
        weeklyDigest: user.weeklyDigest ?? false,
        darkMode: user.darkMode ?? true,
        autoIndex: user.autoIndex ?? true,
      });
      setUnit(user.measurementUnit || "metric");
      if (user.campus?.settings?.buildings) {
        setBuildings(user.campus.settings.buildings);
      }
      if (user.campus?.settings?.targets) {
        setTargets({
          co2TargetKg: user.campus.settings.targets.co2TargetKg || "",
          wasteTargetKg: user.campus.settings.targets.wasteTargetKg || ""
        });
      }
      if (user.campus?.settings?.regulatoryLimits) {
        setRegulatoryLimits({
          maxCarbonKgCo2e: user.campus.settings.regulatoryLimits.maxCarbonKgCo2e || "",
          maxEnergyKwh: user.campus.settings.regulatoryLimits.maxEnergyKwh || "",
          maxWaterLiters: user.campus.settings.regulatoryLimits.maxWaterLiters || "",
          maxWasteKg: user.campus.settings.regulatoryLimits.maxWasteKg || ""
        });
      }
    }
  }, [user]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (payload: any) => {
      await api.put('/users/me/settings', payload);
    },
    onSuccess: () => {
      fetchMe(); // Refresh user state in store
      toast.success("Settings saved");
    }
  });

  const addBuildingMutation = useMutation({
    mutationFn: async (name: string) => {
      await api.post('/campuses/me/buildings', { name });
    },
    onSuccess: () => {
      fetchMe();
      toast.success("Building added");
      setNewBuilding("");
    }
  });

  const removeBuildingMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/campuses/me/buildings/${id}`);
    },
    onSuccess: () => {
      fetchMe();
      toast.success("Building removed");
    }
  });

  const updateTargetsMutation = useMutation({
    mutationFn: async (payload: { co2TargetKg?: number; wasteTargetKg?: number }) => {
      await api.patch('/campuses/me/targets', payload);
    },
    onSuccess: () => {
      fetchMe();
      toast.success("Campus targets updated");
    }
  });

  const updateRegulatoryLimitsMutation = useMutation({
    mutationFn: async (payload: any) => {
      await api.patch('/campuses/me/regulatory-limits', payload);
    },
    onSuccess: () => {
      fetchMe();
      toast.success("Regulatory limits updated");
    }
  });

  const flip = (k: string) => {
    const newVal = !toggles[k];
    setToggles((t) => ({ ...t, [k]: newVal }));
    
    const payloadMap: any = {
      notifications: { pushAlerts: newVal },
      weeklyDigest: { weeklyDigest: newVal },
      darkMode: { darkMode: newVal },
      autoIndex: { autoIndex: newVal }
    };
    updateSettingsMutation.mutate(payloadMap[k]);
  };

  const changeUnit = (newUnit: string) => {
    setUnit(newUnit);
    updateSettingsMutation.mutate({ measurementUnit: newUnit });
  };

  const addBuilding = () => {
    if (newBuilding.trim()) {
      addBuildingMutation.mutate(newBuilding.trim());
    }
  };

  const removeBuilding = (id: string) => {
    removeBuildingMutation.mutate(id);
  };

  const exportData = () => {
    // Simulate CSV export
    const content = "month,tCO2e,water,energy\nMay,45,1800,4300\nJun,43,1750,4100";
    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecovision_export.csv';
    a.click();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 760, paddingBottom: 40 }}>
      <div>
        <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Settings</h1>
        <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>Calibrate how EcoVision tracks, reports, and reaches you.</p>
      </div>

      <Panel>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 4 }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: COLORS.sageDim, display: "flex", alignItems: "center", justifyContent: "center", color: COLORS.bone, fontWeight: 600, fontSize: 18 }}>
            {user?.fullName?.substring(0,2).toUpperCase() || 'UI'}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ color: COLORS.bone, fontSize: 16, fontWeight: 600 }}>{user?.fullName || 'UI Tester'}</div>
            <div style={{ color: COLORS.boneFaint, fontSize: 12 }}>{user?.email || 'ui.tester@ecovision.campus'} · {user?.role || 'Admin'}</div>
          </div>
          <button style={{
            background: "transparent", border: `1px solid ${COLORS.panelBorder}`, color: COLORS.boneFaint,
            borderRadius: 6, padding: "8px 14px", fontSize: 12, cursor: "pointer",
          }}>Edit profile</button>
        </div>
      </Panel>

      {['ADMIN', 'SUSTAINABILITY_OFFICER'].includes(user?.role || '') && (
        <>
          <Panel>
            <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 4px 0" }}>Campus Structure</h3>
        <p style={{ color: COLORS.boneFaint, fontSize: 12, marginBottom: 16 }}>Manage the buildings and departments tracked in your emissions profile.</p>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          {buildings.map((b: any) => (
            <div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: COLORS.bg, borderRadius: 6, border: `1px solid ${COLORS.panelBorder}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: COLORS.bone, fontSize: 13.5 }}>
                <MapPin size={14} color={COLORS.boneFaint} /> {b.name}
              </div>
              <button disabled={removeBuildingMutation.isPending} onClick={() => removeBuilding(b.id)} style={{ background: "transparent", border: "none", cursor: removeBuildingMutation.isPending ? "not-allowed" : "pointer", color: COLORS.boneFaint, opacity: removeBuildingMutation.isPending ? 0.5 : 1 }}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        
        <div style={{ display: "flex", gap: 10 }}>
          <input 
            value={newBuilding}
            onChange={(e) => setNewBuilding(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addBuilding()}
            placeholder="Add new building..." 
            style={{ flex: 1, background: COLORS.bg, border: `1px solid ${COLORS.panelBorder}`, borderRadius: 6, padding: "10px 14px", color: COLORS.bone, fontSize: 13.5, outline: "none" }} 
          />
          <button disabled={addBuildingMutation.isPending} onClick={addBuilding} style={{ background: COLORS.panelBorder, color: COLORS.bone, border: "none", borderRadius: 6, padding: "0 16px", cursor: addBuildingMutation.isPending ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 13, opacity: addBuildingMutation.isPending ? 0.7 : 1 }}>
            {addBuildingMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add
          </button>
        </div>
      </Panel>

      <Panel>
        <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: 6 }}><Target size={15} color={COLORS.sage} /> Campus Reduction Targets</h3>
        <p style={{ color: COLORS.boneFaint, fontSize: 12, marginBottom: 16 }}>Set annual reduction goals. Progress is tracked automatically on the dashboard.</p>
        
        <div style={{ display: "flex", gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.boneFaint, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, display: "block" }}>Annual CO₂ Target (kg)</label>
              {parseFloat(targets.co2TargetKg as string) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input 
              type="number" 
              value={targets.co2TargetKg} 
              onChange={(e) => setTargets({ ...targets, co2TargetKg: e.target.value })} 
              placeholder="e.g. 50000"
              style={{ width: "100%", background: COLORS.bg, border: `1px solid ${parseFloat(targets.co2TargetKg as string) < 0 ? COLORS.amber : COLORS.panelBorder}`, borderRadius: 6, padding: "10px 14px", color: COLORS.bone, fontSize: 13.5, outline: "none", boxSizing: "border-box" }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.boneFaint, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, display: "block" }}>Annual Waste Target (kg)</label>
              {parseFloat(targets.wasteTargetKg as string) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input 
              type="number" 
              value={targets.wasteTargetKg} 
              onChange={(e) => setTargets({ ...targets, wasteTargetKg: e.target.value })} 
              placeholder="e.g. 10000"
              style={{ width: "100%", background: COLORS.bg, border: `1px solid ${parseFloat(targets.wasteTargetKg as string) < 0 ? COLORS.amber : COLORS.panelBorder}`, borderRadius: 6, padding: "10px 14px", color: COLORS.bone, fontSize: 13.5, outline: "none", boxSizing: "border-box" }}
            />
          </div>
        </div>
        <button 
          disabled={updateTargetsMutation.isPending || parseFloat(targets.co2TargetKg as string) < 0 || parseFloat(targets.wasteTargetKg as string) < 0} 
          onClick={() => updateTargetsMutation.mutate({ co2TargetKg: parseFloat(targets.co2TargetKg as string) || undefined, wasteTargetKg: parseFloat(targets.wasteTargetKg as string) || undefined })}
          style={{ background: COLORS.sage, color: COLORS.bg, border: "none", borderRadius: 6, padding: "10px 20px", marginTop: 16, cursor: (updateTargetsMutation.isPending || parseFloat(targets.co2TargetKg as string) < 0 || parseFloat(targets.wasteTargetKg as string) < 0) ? "not-allowed" : "pointer", fontWeight: 600, fontSize: 13, opacity: (updateTargetsMutation.isPending || parseFloat(targets.co2TargetKg as string) < 0 || parseFloat(targets.wasteTargetKg as string) < 0) ? 0.7 : 1 }}>
          {updateTargetsMutation.isPending ? <Loader2 size={14} className="animate-spin" style={{ display: "inline-block", verticalAlign: "middle", marginRight: 6 }} /> : null} Save Targets
        </button>
      </Panel>

      <Panel>
        <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: 6 }}><AlertTriangle size={15} color={COLORS.amber} /> Regulatory Compliance Limits</h3>
        <p style={{ color: COLORS.boneFaint, fontSize: 12, marginBottom: 16 }}>Set legal or mandated annual limits. System will flag when approaching these boundaries.</p>
        
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.boneFaint, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, display: "block" }}>Max CO₂ Limit (kg)</label>
              {parseFloat(regulatoryLimits.maxCarbonKgCo2e as string) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input type="number" value={regulatoryLimits.maxCarbonKgCo2e} onChange={(e) => setRegulatoryLimits({ ...regulatoryLimits, maxCarbonKgCo2e: e.target.value })} placeholder="e.g. 100000" style={{ width: "100%", background: COLORS.bg, border: `1px solid ${parseFloat(regulatoryLimits.maxCarbonKgCo2e as string) < 0 ? COLORS.amber : COLORS.panelBorder}`, borderRadius: 6, padding: "10px 14px", color: COLORS.bone, fontSize: 13.5, outline: "none", boxSizing: "border-box" }} />
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.boneFaint, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, display: "block" }}>Max Energy Limit (kWh)</label>
              {parseFloat(regulatoryLimits.maxEnergyKwh as string) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input type="number" value={regulatoryLimits.maxEnergyKwh} onChange={(e) => setRegulatoryLimits({ ...regulatoryLimits, maxEnergyKwh: e.target.value })} placeholder="e.g. 500000" style={{ width: "100%", background: COLORS.bg, border: `1px solid ${parseFloat(regulatoryLimits.maxEnergyKwh as string) < 0 ? COLORS.amber : COLORS.panelBorder}`, borderRadius: 6, padding: "10px 14px", color: COLORS.bone, fontSize: 13.5, outline: "none", boxSizing: "border-box" }} />
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.boneFaint, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, display: "block" }}>Max Water Limit (L)</label>
              {parseFloat(regulatoryLimits.maxWaterLiters as string) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input type="number" value={regulatoryLimits.maxWaterLiters} onChange={(e) => setRegulatoryLimits({ ...regulatoryLimits, maxWaterLiters: e.target.value })} placeholder="e.g. 2000000" style={{ width: "100%", background: COLORS.bg, border: `1px solid ${parseFloat(regulatoryLimits.maxWaterLiters as string) < 0 ? COLORS.amber : COLORS.panelBorder}`, borderRadius: 6, padding: "10px 14px", color: COLORS.bone, fontSize: 13.5, outline: "none", boxSizing: "border-box" }} />
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label style={{ color: COLORS.boneFaint, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, display: "block" }}>Max Waste Limit (kg)</label>
              {parseFloat(regulatoryLimits.maxWasteKg as string) < 0 && <span style={{ color: COLORS.amber, fontSize: 11 }}>Must be positive</span>}
            </div>
            <input type="number" value={regulatoryLimits.maxWasteKg} onChange={(e) => setRegulatoryLimits({ ...regulatoryLimits, maxWasteKg: e.target.value })} placeholder="e.g. 50000" style={{ width: "100%", background: COLORS.bg, border: `1px solid ${parseFloat(regulatoryLimits.maxWasteKg as string) < 0 ? COLORS.amber : COLORS.panelBorder}`, borderRadius: 6, padding: "10px 14px", color: COLORS.bone, fontSize: 13.5, outline: "none", boxSizing: "border-box" }} />
          </div>
        </div>
        <button 
          disabled={updateRegulatoryLimitsMutation.isPending || parseFloat(regulatoryLimits.maxCarbonKgCo2e as string) < 0 || parseFloat(regulatoryLimits.maxEnergyKwh as string) < 0 || parseFloat(regulatoryLimits.maxWaterLiters as string) < 0 || parseFloat(regulatoryLimits.maxWasteKg as string) < 0} 
          onClick={() => updateRegulatoryLimitsMutation.mutate({
            maxCarbonKgCo2e: parseFloat(regulatoryLimits.maxCarbonKgCo2e as string) || undefined,
            maxEnergyKwh: parseFloat(regulatoryLimits.maxEnergyKwh as string) || undefined,
            maxWaterLiters: parseFloat(regulatoryLimits.maxWaterLiters as string) || undefined,
            maxWasteKg: parseFloat(regulatoryLimits.maxWasteKg as string) || undefined,
          })}
          style={{ background: COLORS.amber, color: COLORS.bg, border: "none", borderRadius: 6, padding: "10px 20px", marginTop: 16, cursor: (updateRegulatoryLimitsMutation.isPending || parseFloat(regulatoryLimits.maxCarbonKgCo2e as string) < 0 || parseFloat(regulatoryLimits.maxEnergyKwh as string) < 0 || parseFloat(regulatoryLimits.maxWaterLiters as string) < 0 || parseFloat(regulatoryLimits.maxWasteKg as string) < 0) ? "not-allowed" : "pointer", fontWeight: 600, fontSize: 13, opacity: (updateRegulatoryLimitsMutation.isPending || parseFloat(regulatoryLimits.maxCarbonKgCo2e as string) < 0 || parseFloat(regulatoryLimits.maxEnergyKwh as string) < 0 || parseFloat(regulatoryLimits.maxWaterLiters as string) < 0 || parseFloat(regulatoryLimits.maxWasteKg as string) < 0) ? 0.7 : 1 }}>
          {updateRegulatoryLimitsMutation.isPending ? <Loader2 size={14} className="animate-spin" style={{ display: "inline-block", verticalAlign: "middle", marginRight: 6 }} /> : null} Save Limits
        </button>
      </Panel>
        </>
      )}

      <Panel>
        <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 4px 0" }}>Notifications</h3>
        <SettingsRow Icon={Bell} title="Push alerts" desc="Real-time pings for emission spikes and threshold breaches." style={{ borderBottom: `1px solid ${COLORS.panelBorder}` }}
          control={<Rocker on={toggles.notifications} onToggle={() => flip("notifications")} loading={updateSettingsMutation.isPending} />} />
        <SettingsRow Icon={Mail} title="Weekly digest" desc="A Monday summary of your campus's footprint, emailed to you." style={{ borderBottom: "none", paddingBottom: 0 }}
          control={<Rocker on={toggles.weeklyDigest} onToggle={() => flip("weeklyDigest")} loading={updateSettingsMutation.isPending} />} />
      </Panel>

      <Panel>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
          <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 15, margin: 0 }}>Display & Data</h3>
          <button onClick={exportData} style={{
            background: "rgba(95,191,143,0.15)", border: `1px solid ${COLORS.sage}`, color: COLORS.sage,
            borderRadius: 6, padding: "6px 12px", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6
          }}>
            <Download size={14} /> Export CSV
          </button>
        </div>
        
        <SettingsRow Icon={Moon} title="Dark interface" desc="Use the low-light theme across the dashboard." style={{ borderBottom: `1px solid ${COLORS.panelBorder}` }}
          control={<Rocker on={toggles.darkMode} onToggle={() => flip("darkMode")} loading={updateSettingsMutation.isPending} />} />
        <SettingsRow Icon={Database} title="Auto-index documents" desc="New uploads are embedded into the AI knowledge base automatically." style={{ borderBottom: `1px solid ${COLORS.panelBorder}` }}
          control={<Rocker on={toggles.autoIndex} onToggle={() => flip("autoIndex")} loading={updateSettingsMutation.isPending} />} />
        <SettingsRow Icon={Globe} title="Measurement units" desc="Used for emissions, energy, and waste readouts." style={{ borderBottom: "none", paddingBottom: 0 }}
          control={
            <div style={{ display: "flex", border: `1px solid ${COLORS.panelBorder}`, borderRadius: 6, overflow: "hidden", opacity: updateSettingsMutation.isPending ? 0.7 : 1 }}>
              {["metric", "imperial"].map((u) => (
                <button key={u} disabled={updateSettingsMutation.isPending} onClick={() => changeUnit(u)} style={{
                  padding: "7px 14px", fontSize: 11.5, letterSpacing: 0.4, textTransform: "uppercase",
                  border: "none", cursor: updateSettingsMutation.isPending ? "not-allowed" : "pointer", fontFamily: "'IBM Plex Mono', monospace",
                  background: unit === u ? COLORS.sage : "transparent",
                  color: unit === u ? COLORS.bg : COLORS.boneFaint,
                }}>{u}</button>
              ))}
            </div>
          } />
      </Panel>

      {['ADMIN', 'SUSTAINABILITY_OFFICER'].includes(user?.role || '') && (
        <Panel style={{ borderColor: "rgba(232,162,75,0.3)" }}>
          <h3 style={{ color: COLORS.amber, fontFamily: "'Fraunces', serif", fontSize: 15, margin: "0 0 4px 0" }}>Danger Zone</h3>
        <SettingsRow Icon={Shield} title="Clear knowledge base" desc="Permanently remove all indexed documents from the AI's context." style={{ borderBottom: "none", paddingBottom: 0 }}
          control={
            <button style={{
              background: "transparent", border: `1px solid ${COLORS.amber}`, color: COLORS.amber,
              borderRadius: 6, padding: "8px 14px", fontSize: 12, cursor: "pointer",
            }}>Clear</button>
          } />
      </Panel>
      )}
    </div>
  );
};
