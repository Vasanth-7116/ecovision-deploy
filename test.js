fetch("http://127.0.0.1:8001/api/v1/chat/stream", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": "eco_svc_k_9f8b2c4d5e6a7b8c9d0e1f2a3b4c5d6e"
  },
  body: JSON.stringify({
    session_id: "test",
    messages: [{ role: "user", content: "test" }],
    use_rag: false,
    temperature: 0.3
  })
}).then(res => res.text()).then(console.log).catch(console.error);

