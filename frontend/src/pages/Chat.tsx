/* eslint-disable react-hooks/immutability */
import { useState, useRef, useEffect } from "react";
import { Sparkles, Send } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { COLORS } from '../lib/theme';
import { api } from '../api/client';

export const Chat = () => {
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [chat, setChat] = useState([
    { from: "ai", text: "Hello! I am EcoVision AI. How can I help you with your campus sustainability goals today?" },
  ]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chat, loading]);
  
  const send = async (overrideMsg?: string) => {
    const text = overrideMsg || msg;
    if (!text.trim()) return;
    
    // Add user message
    const userMsg = { from: "user", text };
    setChat(prev => [...prev, userMsg]);
    setMsg("");
    setLoading(true);

    try {
      let currentSessionId = sessionId;
      if (!currentSessionId) {
        const sessionRes = await api.post('/chat/sessions');
        currentSessionId = sessionRes.data.id;
        setSessionId(currentSessionId);
      }

      const response = await api.post(`/chat/sessions/${currentSessionId}/messages`, {
        content: text,
        useRag: true
      });

      let aiText = response.data.content;
      if (response.data.sources && response.data.sources.length > 0) {
        aiText += "\n\n**Sources:**\n" + response.data.sources.map((d: any) => `- [${d.filename}] (Confidence: ${Math.round(d.similarity_score * 100)}%)`).join("\n");
      }

      setChat(prev => [...prev, { from: "ai", text: aiText }]);
      setLoading(false);
    } catch (err: any) {
      console.error(err);
      setChat(prev => [...prev, { from: "ai", text: "Sorry, I am having trouble connecting to the AI service right now." }]);
      setLoading(false);
    }
  };
  
  const chips = [
    "Analyze Q3 emissions", 
    "How do I route E-Waste?", 
    "Generate weekly digest"
  ];
  
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 16, borderBottom: `1px solid ${COLORS.panelBorder}` }}>
        <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(95,191,143,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Sparkles size={17} color={COLORS.sage} />
        </div>
        <div>
          <div style={{ color: COLORS.bone, fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600 }}>EcoVision Assistant</div>
          <div style={{ color: COLORS.boneFaint, fontSize: 11.5 }}>Powered by IBM WatsonX Granite</div>
        </div>
      </div>
      
      <div style={{ flex: 1, padding: "20px 0", display: "flex", flexDirection: "column", gap: 12, overflowY: "auto" }}>
        {chat.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.from === "ai" ? "flex-start" : "flex-end",
            background: m.from === "ai" ? COLORS.panel : "rgba(95,191,143,0.15)",
            border: m.from === "ai" ? `1px solid ${COLORS.panelBorder}` : `1px solid rgba(95,191,143,0.3)`,
            borderRadius: 10, padding: "12px 16px", maxWidth: "80%",
            color: COLORS.bone, fontSize: 13.5, lineHeight: 1.6,
          }}>
            {m.from === "ai" ? (
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({node, ...props}) => <a {...props} style={{ color: COLORS.amber, textDecoration: "none" }} />,
                  ul: ({node, ...props}) => <ul {...props} style={{ paddingLeft: 20, marginTop: 8, marginBottom: 8, background: "rgba(0,0,0,0.2)", padding: "12px 12px 12px 28px", borderRadius: 8, borderLeft: `2px solid ${COLORS.sage}` }} />,
                  li: ({node, ...props}) => <li {...props} style={{ marginBottom: 4, fontSize: 12, color: COLORS.boneFaint }} />,
                  strong: ({node, ...props}) => <strong {...props} style={{ color: COLORS.sage, fontWeight: 600, display: "flex", alignItems: "center", gap: 6, marginTop: 12 }} />
                }}
              >
                {m.text}
              </ReactMarkdown>
            ) : (
              m.text
            )}
          </div>
        ))}
        {loading && (
          <div style={{
            alignSelf: "flex-start",
            background: COLORS.panel,
            border: `1px solid ${COLORS.panelBorder}`,
            borderRadius: 10, padding: "12px 16px",
            color: COLORS.boneFaint, fontSize: 13.5, fontStyle: "italic"
          }}>
            <Sparkles size={12} style={{ display: 'inline', marginRight: 6, animation: 'pulse 2s infinite' }} />
            Analyzing data...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <div style={{ paddingBottom: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
        {chips.map(chip => (
          <button 
            key={chip}
            onClick={() => send(chip)}
            style={{
              background: "transparent", border: `1px solid ${COLORS.panelBorder}`,
              color: COLORS.boneFaint, padding: "6px 12px", borderRadius: 20,
              fontSize: 12, cursor: "pointer", transition: "all 0.2s"
            }}
            onMouseOver={(e) => e.currentTarget.style.borderColor = COLORS.sage}
            onMouseOut={(e) => e.currentTarget.style.borderColor = COLORS.panelBorder}
          >
            {chip}
          </button>
        ))}
      </div>
      
      <div style={{ display: "flex", gap: 10, paddingTop: 14, borderTop: `1px solid ${COLORS.panelBorder}` }}>
        <input
          value={msg} onChange={(e) => setMsg(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask about emissions, policies, or upload data..."
          style={{
            flex: 1, background: COLORS.panel, border: `1px solid ${COLORS.panelBorder}`,
            borderRadius: 8, padding: "12px 16px", color: COLORS.bone, fontSize: 13.5, outline: "none",
          }}
        />
        <button onClick={() => send()} disabled={loading} style={{
          background: COLORS.sage, border: "none", borderRadius: 8, width: 44,
          display: "flex", alignItems: "center", justifyContent: "center", cursor: loading ? "not-allowed" : "pointer",
          opacity: loading ? 0.7 : 1
        }}>
          <Send size={16} color={COLORS.bg} />
        </button>
      </div>
    </div>
  );
};
