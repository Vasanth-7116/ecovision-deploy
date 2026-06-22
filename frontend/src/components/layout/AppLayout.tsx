import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { LayoutGrid, Leaf, Trash2, MessageSquare, FileText, Settings as SettingsIcon, Droplet, Activity, Map, Trophy, FileBadge } from 'lucide-react';
import { COLORS } from '../../lib/theme';

const Sidebar = () => {
  const { user } = useAuthStore();
  const location = useLocation();
  
  const items = [
    { id: "/dashboard", label: "Dashboard", Icon: LayoutGrid },
    { id: "/compliance", label: "Compliance & ESG", Icon: FileBadge },
    { id: "/trends", label: "Historical Trends", Icon: Activity },
    { id: "/resources", label: "Resource Logging", Icon: Leaf },
    { id: "/telemetry", label: "Live Telemetry", Icon: Activity },
    { id: "/heatmap", label: "Heatmap", Icon: Map },
    { id: "/leaderboard", label: "Leaderboard", Icon: Trophy },
    { id: "/carbon", label: "Carbon Footprint", Icon: Leaf },
    { id: "/waste", label: "Waste Advisor", Icon: Trash2 },
    { id: "/chat", label: "AI Assistant", Icon: MessageSquare },
    { id: "/documents", label: "Documents", Icon: FileText },
    { id: "/settings", label: "Settings", Icon: SettingsIcon },
  ];

  return (
    <div style={{
      width: 248, background: COLORS.bg, borderRight: `1px solid ${COLORS.panelBorder}`,
      display: "flex", flexDirection: "column", height: "100%", flexShrink: 0,
      fontFamily: "'IBM Plex Mono', monospace",
    }}>
      <div style={{ padding: "22px 20px", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8, background: COLORS.sage,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Droplet size={17} color={COLORS.bg} strokeWidth={2.5} />
        </div>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 17, color: COLORS.bone, letterSpacing: 0.2 }}>
          EcoVision
        </div>
      </div>

      <div style={{ flex: 1, padding: "8px 12px", display: "flex", flexDirection: "column", gap: 2 }}>
        {items.map(({ id, label, Icon }) => {
          const isActive = location.pathname.startsWith(id);
          return (
            <Link
              key={id}
              to={id}
              style={{
                display: "flex", alignItems: "center", gap: 11, padding: "10px 12px",
                borderRadius: 6, border: "none", cursor: "pointer", textAlign: "left",
                background: isActive ? "rgba(95,191,143,0.12)" : "transparent",
                borderLeft: isActive ? `2px solid ${COLORS.sage}` : "2px solid transparent",
                color: isActive ? COLORS.sage : COLORS.boneFaint,
                fontSize: 13.5, fontFamily: "inherit", letterSpacing: 0.3,
                transition: "all 0.15s",
                textDecoration: "none"
              }}
            >
              <Icon size={16} strokeWidth={2} />
              {label}
            </Link>
          );
        })}
      </div>

      <div style={{
        padding: "16px 20px", borderTop: `1px solid ${COLORS.panelBorder}`,
        display: "flex", alignItems: "center", gap: 10,
      }}>
        <div style={{
          width: 30, height: 30, borderRadius: "50%", background: COLORS.sageDim,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: COLORS.bone, fontSize: 12, fontWeight: 600,
        }}>{user?.fullName?.substring(0,2).toUpperCase() || 'UI'}</div>
        <div>
          <div style={{ color: COLORS.bone, fontSize: 13 }}>{user?.fullName || 'UI Tester'}</div>
          <div style={{ color: COLORS.boneFaint, fontSize: 10.5, letterSpacing: 0.5, textTransform: 'uppercase' }}>{user?.role || 'ADMIN'}</div>
        </div>
      </div>
    </div>
  );
};

export const AppLayout = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div style={{
      display: "flex", height: "100vh", background: COLORS.bg,
      fontFamily: "'IBM Plex Mono', monospace",
    }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" />
      <Sidebar />
      <div style={{ flex: 1, padding: 28, overflowY: "auto" }}>
        <Outlet />
      </div>
    </div>
  );
};
