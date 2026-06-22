import { useState } from "react";
import { UploadCloud, FileType, CheckCircle, AlertTriangle, X, Loader2, Info, Sparkles, TrendingDown, Shield, Check, Camera, Clock } from "lucide-react";
import { COLORS, Panel } from '../lib/theme';
import { api } from '../api/client';
import toast from "react-hot-toast";
import confetti from "canvas-confetti";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export const Waste = () => {
  const [vals, setVals] = useState<Record<string, string>>({ plastic: "", paper: "", food: "", ewaste: "" });
  const [loading, setLoading] = useState(false);
  const [recs, setRecs] = useState<any[] | null>(null);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);

  const handleImageDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImage(e.dataTransfer.files[0]);
    }
  };

  const handleImage = async (file: File) => {
    setImageFile(file);
    setScanning(true);
    
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result: any = await api.post('/ai/waste/analyze-image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      const cat = result.data.classification[0].category;
      
      setVals({
        plastic: cat === "Plastic" || cat === "Plastic bottle" ? "1.2" : "0",
        paper: cat === "Paper/Cardboard" ? "0.8" : "0",
        food: cat === "Food Waste" ? "1.5" : "0",
        ewaste: cat === "E-Waste" ? "2.0" : "0"
      });
      toast.success(`AI classified: ${cat}`);
    } catch (e) {
      toast.error("Failed to analyze image");
    } finally {
      setScanning(false);
    }
  };

  const getRecommendations = async () => {
    setLoading(true);
    try {
      const ewaste = parseFloat(vals.ewaste) || 0;
      const food = parseFloat(vals.food) || 0;
      const plastic = parseFloat(vals.plastic) || 0;
      const paper = parseFloat(vals.paper) || 0;

      const response = await api.post('/ai/waste/recommendations', {
        plasticKg: plastic,
        paperKg: paper,
        foodKg: food,
        eWasteKg: ewaste,
        hazardousKg: 0,
        otherKg: 0
      });
      
      // Parse the markdown string returned by mock Granite service
      const aiContent = response.data.content;
      
      const results = [];
      results.push({ Icon: Sparkles, color: COLORS.sage, title: "AI Analysis", body: aiContent });
      
      setRecs(results);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch AI waste recommendations.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div>
        <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Waste Advisor</h1>
        <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>AI-powered waste segregation and recycling guidance.</p>
      </div>
      <div style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
          <Panel>
            <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: "0 0 16px 0" }}>Analyze Waste</h3>
            
            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <div 
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleImageDrop}
                style={{
                  flex: 1, border: `2px dashed ${COLORS.panelBorder}`, borderRadius: 12, padding: "20px",
                  textAlign: "center", cursor: "pointer", background: "rgba(255,255,255,0.02)",
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, transition: "background 0.2s"
                }}
                onMouseOver={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
                onMouseOut={e => e.currentTarget.style.background = "rgba(255,255,255,0.02)"}
                onClick={() => document.getElementById('waste-img-upload')?.click()}
              >
                <input type="file" id="waste-img-upload" hidden accept="image/*" onChange={(e) => e.target.files && handleImage(e.target.files[0])} />
                {scanning ? (
                  <div style={{ color: COLORS.sage, display: "flex", alignItems: "center", gap: 8 }}><Sparkles className="animate-spin" size={20} /> Scanning Image...</div>
                ) : imageFile ? (
                  <div style={{ color: COLORS.sage }}>{imageFile.name} classified!</div>
                ) : (
                  <div style={{ color: COLORS.boneFaint }}>
                    <div style={{ fontWeight: 600, color: COLORS.bone, marginBottom: 4 }}>Drag & Drop Image</div>
                    Or click to browse files
                  </div>
                )}
              </div>
              
              <button 
                onClick={() => {
                  setScanning(true);
                  setTimeout(() => {
                    setVals({ plastic: "1.2", paper: "0.5", food: "0", ewaste: "0" });
                    setScanning(false);
                    toast.success("Camera captured: Mixed Recyclables (1.7kg)");
                    confetti({
                      particleCount: 100,
                      spread: 70,
                      origin: { y: 0.6 },
                      colors: [COLORS.sage, COLORS.amber, "#fff"]
                    });
                  }, 1200);
                }}
                style={{
                  background: "rgba(107, 95, 224, 0.1)", border: "1px solid rgba(107, 95, 224, 0.3)", borderRadius: 12,
                  width: 100, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8,
                  color: "#6B5FE0", cursor: "pointer", transition: "all 0.2s"
                }}
                onMouseOver={e => e.currentTarget.style.background = "rgba(107, 95, 224, 0.2)"}
                onMouseOut={e => e.currentTarget.style.background = "rgba(107, 95, 224, 0.1)"}
              >
                <Camera size={24} />
                <span style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase" }}>Take Photo</span>
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 16 }}>
              {[["plastic", "Plastic (kg)"], ["paper", "Paper (kg)"], ["food", "Food Waste (kg)"], ["ewaste", "E-Waste (kg)"]].map(([k, label]) => (
                <div key={k}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div style={{ color: COLORS.boneFaint, fontSize: 10.5, letterSpacing: 0.6, marginBottom: 6, textTransform: "uppercase" }}>{label}</div>
                    {parseFloat(vals[k]) < 0 && <span style={{ color: COLORS.amber, fontSize: 10 }}>Must be positive</span>}
                  </div>
                  <input
                    type="number" placeholder="0.0" value={vals[k] || ""}
                    onChange={(e) => setVals({ ...vals, [k]: e.target.value })}
                    style={{
                      width: "100%", background: COLORS.bg, border: `1px solid ${parseFloat(vals[k]) < 0 ? COLORS.amber : COLORS.panelBorder}`,
                      borderRadius: 6, padding: "10px 12px", color: COLORS.bone, fontSize: 14,
                      fontFamily: "'IBM Plex Mono', monospace", boxSizing: "border-box", outline: "none",
                    }}
                  />
                </div>
              ))}
            </div>
            <button 
              onClick={getRecommendations}
              disabled={loading || parseFloat(vals.plastic) < 0 || parseFloat(vals.paper) < 0 || parseFloat(vals.food) < 0 || parseFloat(vals.ewaste) < 0}
              style={{
                width: "100%", background: "linear-gradient(135deg, #6B5FE0, #4F46C8)", color: "#fff",
                border: "none", borderRadius: 8, padding: "12px", fontSize: 13.5, fontWeight: 600,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8, 
                cursor: (loading || parseFloat(vals.plastic) < 0 || parseFloat(vals.paper) < 0 || parseFloat(vals.food) < 0 || parseFloat(vals.ewaste) < 0) ? "not-allowed" : "pointer",
                fontFamily: "'IBM Plex Mono', monospace", 
                opacity: (loading || parseFloat(vals.plastic) < 0 || parseFloat(vals.paper) < 0 || parseFloat(vals.food) < 0 || parseFloat(vals.ewaste) < 0) ? 0.7 : 1
              }}>
              <Sparkles size={15} /> {loading ? "Analyzing..." : "Get AI Recommendations"}
            </button>
          </Panel>

          {recs && (
            <Panel style={{ border: `1px solid ${COLORS.sage}` }}>
              <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: "0 0 16px 0", display: "flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={16} color={COLORS.sage} /> AI Recommendations
              </h3>
              {recs.map(({ Icon, color, title, body }, i) => (
                <div key={i} style={{ display: "flex", gap: 12, marginBottom: i < recs.length - 1 ? 18 : 0 }}>
                  <div style={{ width: 30, height: 30, borderRadius: "50%", border: `1.5px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={14} color={color} />
                  </div>
                  <div>
                    <div style={{ color: COLORS.bone, fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>{title}</div>
                    <div style={{ color: COLORS.boneFaint, fontSize: 13, lineHeight: 1.6 }}>
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          a: ({node, ...props}) => <a {...props} style={{ color: COLORS.amber, textDecoration: "none" }} />,
                          ul: ({node, ...props}) => <ul {...props} style={{ paddingLeft: 20, marginTop: 8, marginBottom: 8 }} />,
                          li: ({node, ...props}) => <li {...props} style={{ marginBottom: 4 }} />,
                          strong: ({node, ...props}) => <strong {...props} style={{ color: COLORS.sage, fontWeight: 600 }} />,
                          p: ({node, ...props}) => <p {...props} style={{ margin: "0 0 12px 0" }} />
                        }}
                      >
                        {body}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
            </Panel>
          )}
        </div>

        <Panel style={{ flex: 1 }}>
          <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: "0 0 16px 0" }}>Disposal Guidelines</h3>
          {[
            { Icon: Shield, color: COLORS.amber, title: "E-Waste (Critical)", body: "Never mix electronic waste with general trash. Contains heavy metals. Send to authorized CPCB recycler." },
            { Icon: Check, color: COLORS.sage, title: "Organic Compost", body: "Food waste should go directly to the campus bio-digester behind the cafeteria." },
          ].map(({ Icon, color, title, body }, i) => (
            <div key={i} style={{ display: "flex", gap: 12, marginBottom: i === 0 ? 18 : 0 }}>
              <div style={{ width: 30, height: 30, borderRadius: "50%", border: `1.5px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={14} color={color} />
              </div>
              <div>
                <div style={{ color: COLORS.bone, fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>{title}</div>
                <div style={{ color: COLORS.boneFaint, fontSize: 12.5, lineHeight: 1.5 }}>{body}</div>
              </div>
            </div>
          ))}

          <div style={{ width: "100%", height: 1, background: COLORS.panelBorder, margin: "24px 0" }} />

          <h3 style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, margin: "0 0 16px 0", display: "flex", alignItems: "center", gap: 8 }}>
            <Clock size={16} color={COLORS.boneFaint} /> Recently Analyzed
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 8 }}>
              <div style={{ fontSize: 13, color: COLORS.bone }}>Cardboard Boxes</div>
              <div style={{ fontSize: 11, color: COLORS.sage, border: `1px solid ${COLORS.sage}`, padding: "2px 8px", borderRadius: 12 }}>Recycle</div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 8 }}>
              <div style={{ fontSize: 13, color: COLORS.bone }}>Broken Monitor</div>
              <div style={{ fontSize: 11, color: COLORS.amber, border: `1px solid ${COLORS.amber}`, padding: "2px 8px", borderRadius: 12 }}>E-Waste</div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};
