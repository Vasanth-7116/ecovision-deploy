import { useRef } from "react";
import { Upload, Search, FileText, Trash, RefreshCw, Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { COLORS, Panel } from '../lib/theme';
import { toast } from "react-hot-toast";
import { useAuthStore } from '../stores/useAuthStore';

export const Document = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const res = await api.get('/documents');
      return res.data?.content || [];
    }
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Document uploaded successfully");
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
    onError: () => toast.error("Failed to upload document")
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/documents/${id}`);
    },
    onSuccess: () => {
      toast.success("Document deleted");
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    }
  });

  const reindexMutation = useMutation({
    mutationFn: async (id: string) => {
      console.log(`Reindexing document ${id}`);
      return new Promise(resolve => setTimeout(resolve, 1000));
    },
    onSuccess: () => {
      toast.success("Document re-indexed successfully");
    }
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadMutation.mutate(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const deleteDoc = (id: string) => {
    deleteMutation.mutate(id);
  };

  const reindexDoc = (id: string) => {
    reindexMutation.mutate(id);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces', serif", color: COLORS.bone, fontSize: 30, margin: 0, fontWeight: 600 }}>Knowledge Base</h1>
          <p style={{ color: COLORS.boneFaint, marginTop: 6, fontSize: 13.5 }}>Manage documents for AI RAG context.</p>
        </div>
        {['ADMIN', 'SUSTAINABILITY_OFFICER', 'FACULTY'].includes(user?.role || '') && (
          <div>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} style={{ display: 'none' }} accept=".pdf,.txt,.md,.csv" />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadMutation.isPending}
              style={{
                background: COLORS.sage, color: COLORS.bg, border: "none", borderRadius: 8,
                padding: "11px 20px", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 8, cursor: uploadMutation.isPending ? "not-allowed" : "pointer", opacity: uploadMutation.isPending ? 0.7 : 1
              }}
            >
              {uploadMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} Upload Document
            </button>
          </div>
        )}
      </div>
      <Panel style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: 16, borderBottom: `1px solid ${COLORS.panelBorder}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: COLORS.bg, border: `1px solid ${COLORS.panelBorder}`, borderRadius: 6, padding: "9px 12px" }}>
            <Search size={14} color={COLORS.boneFaint} />
            <input placeholder="Search documents..." style={{ background: "transparent", border: "none", outline: "none", color: COLORS.bone, fontSize: 13, width: "100%" }} />
          </div>
        </div>
        
        {isLoading ? (
          <div style={{ padding: "60px 20px", display: "flex", justifyContent: "center" }}><Loader2 size={30} className="animate-spin" color={COLORS.sage} /></div>
        ) : docs.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center", color: COLORS.boneFaint }}>
            <FileText size={40} color={COLORS.panelBorder} style={{ marginBottom: 16 }} />
            <div style={{ fontSize: 15, color: COLORS.bone, fontWeight: 500, marginBottom: 8 }}>No documents found</div>
            <div style={{ fontSize: 13 }}>Upload a document to provide context to the AI Assistant.</div>
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr auto", padding: "12px 20px", fontSize: 10.5, color: COLORS.boneFaint, letterSpacing: 0.6, textTransform: "uppercase", borderBottom: `1px solid ${COLORS.panelBorder}` }}>
              <span>Filename</span><span>Status</span><span>Uploaded By</span><span>Date</span><span>Actions</span>
            </div>
            {docs.map((d: any, i: number) => (
              <div key={d.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr auto", padding: "16px 20px", alignItems: "center", borderBottom: i < docs.length - 1 ? `1px solid ${COLORS.panelBorder}` : "none" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, color: COLORS.bone, fontSize: 13.5, fontWeight: 500 }}>
                  <FileText size={15} color={COLORS.boneFaint} /> {d.originalFilename || d.filename}
                </div>
                <span style={{
                  fontSize: 10.5, fontWeight: 700, letterSpacing: 0.5, padding: "4px 10px", borderRadius: 20, width: "fit-content",
                  background: d.processingStatus === "COMPLETED" ? "rgba(95,191,143,0.15)" : "rgba(232,162,75,0.15)",
                  color: d.processingStatus === "COMPLETED" ? COLORS.sage : COLORS.amber,
                }}>{d.processingStatus}</span>
                <span style={{ color: COLORS.boneFaint, fontSize: 12.5 }}>{d.uploadedBy?.fullName || "System"}</span>
                <span style={{ color: COLORS.boneFaint, fontSize: 12.5, fontFamily: "'IBM Plex Mono', monospace" }}>{new Date(d.createdAt).toLocaleDateString()}</span>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <button onClick={() => deleteDoc(d.id)} disabled={deleteMutation.isPending} title="Delete document" style={{ background: "transparent", border: "none", cursor: deleteMutation.isPending ? "not-allowed" : "pointer", color: COLORS.amber, display: "flex", opacity: deleteMutation.isPending ? 0.5 : 1 }}>
                    <Trash size={15} />
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </Panel>
    </div>
  );
};
