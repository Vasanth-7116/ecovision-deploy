/* eslint-disable react-refresh/only-export-components */
import React from 'react';

export const COLORS = {
  bg: "#0D1B14",
  panel: "#122821",
  panelBorder: "#2A4338",
  bone: "#F2EFE6",
  boneFaint: "#9FB3A8",
  sage: "#5FBF8F",
  sageDim: "#3D7A5C",
  amber: "#E8A24B",
};

export function Panel({ children, style }: { children: React.ReactNode, style?: React.CSSProperties }) {
  return (
    <div style={{
      background: COLORS.panel, border: `1px solid ${COLORS.panelBorder}`,
      borderRadius: 10, padding: 22, ...style,
    }}>
      {children}
    </div>
  );
}

export function StatChip({ Icon, label, value, color }: { Icon: any, label: string, value: string | number, color: string }) {
  return (
    <Panel style={{ flex: 1, padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
      <Icon size={16} color={color} />
      <div style={{ color: COLORS.boneFaint, fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase" }}>{label}</div>
      <div style={{ color: COLORS.bone, fontSize: 22, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>{value}</div>
    </Panel>
  );
}
