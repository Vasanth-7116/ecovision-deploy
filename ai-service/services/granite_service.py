"""
IBM Granite LLM service via WatsonX API.
Handles chat completion, streaming, and specialised sustainability prompts.
"""

import time
import asyncio
from typing import AsyncGenerator, List, Optional, Dict, Any
import structlog
from tenacity import retry, stop_after_attempt, wait_exponential

from config import Settings
from models.schemas import ChatMessage, MessageRole, SourceDocument

log = structlog.get_logger()

SUSTAINABILITY_SYSTEM_PROMPT = """
You are EcoVision AI, an expert sustainability assistant for college campuses and universities.
You are deeply knowledgeable about:
- Environmental science and climate change mitigation
- Campus sustainability practices and green building standards
- Carbon footprint calculation methodologies (GHG Protocol, ISO 14064)
- UN Sustainable Development Goals (SDGs): especially SDG 7, 11, 12, 13
- Energy efficiency, renewable energy, and net-zero pathways
- Waste management, circular economy, and recycling best practices
- Water conservation and LEED certification standards
- Sustainability reporting frameworks (GRI, TCFD, SASB)

When answering:
1. Be specific, actionable, and evidence-based
2. Cite retrieved context documents when available (format: [Source: filename])
3. Use chain-of-thought reasoning for complex calculations
4. Provide recommendations prioritised by impact (High/Medium/Low)
5. Include relevant SDG targets when applicable
6. For carbon calculations, show the formula and intermediate steps
7. Keep responses structured with headers when appropriate
8. Do not make up specific statistics — use retrieved context or say "based on general estimates"

Always end sustainability recommendations with the key metric improvement expected.
""".strip()


class GraniteService:
    """Wrapper around IBM WatsonX Granite models for chat and specialised sustainability tasks."""

    def __init__(self):
        self.settings = Settings()
        self._model = None
        self._setup_client()

    # ------------------------------------------------------------------
    # Initialisation
    # ------------------------------------------------------------------

    def _setup_client(self):
        """Initialise the WatsonX ModelInference client."""
        try:
            from ibm_watsonx_ai import Credentials
            from ibm_watsonx_ai.foundation_models import ModelInference

            if not self.settings.WATSONX_API_KEY or not self.settings.WATSONX_PROJECT_ID:
                log.warning(
                    "WatsonX credentials not configured — running in mock mode. "
                    "Set WATSONX_API_KEY and WATSONX_PROJECT_ID in .env to enable real AI."
                )
                self._model = None
                return

            credentials = Credentials(
                url=self.settings.WATSONX_URL,
                api_key=self.settings.WATSONX_API_KEY,
            )
            self._model = ModelInference(
                model_id=self.settings.GRANITE_MODEL_ID,
                credentials=credentials,
                project_id=self.settings.WATSONX_PROJECT_ID,
                params={
                    "max_new_tokens": self.settings.GRANITE_MAX_TOKENS,
                    "temperature": self.settings.GRANITE_TEMPERATURE,
                    "top_p": self.settings.GRANITE_TOP_P,
                    "repetition_penalty": 1.1,
                },
            )
            log.info("IBM Granite client initialised", model=self.settings.GRANITE_MODEL_ID)
        except ImportError:
            log.warning("ibm-watsonx-ai package not installed — using mock responses for development")
            self._model = None
        except Exception as e:
            log.error("Failed to initialise Granite client", error=str(e))
            self._model = None

    def _get_local_llm(self):
        if not hasattr(self, "_local_llm"):
            log.info("Loading local LLM lazily...")
            try:
                from transformers import pipeline
                import torch
                self._local_llm = pipeline("text-generation", model="HuggingFaceTB/SmolLM-135M-Instruct", device="cpu")
            except Exception as e:
                log.error("Failed to load local LLM", error=str(e))
                self._local_llm = "failed"
        return self._local_llm

    # ------------------------------------------------------------------
    # Prompt building
    # ------------------------------------------------------------------

    def _build_prompt(
        self,
        messages: List[ChatMessage],
        context_docs: Optional[List[SourceDocument]] = None,
    ) -> str:
        """Build a formatted prompt string for Granite Instruct models."""
        prompt_parts: List[str] = []

        # System preamble
        prompt_parts.append(f"<|system|>\n{SUSTAINABILITY_SYSTEM_PROMPT}")

        # Retrieved RAG context
        if context_docs:
            context_text = "\n\n--- Retrieved Context Documents ---\n"
            for i, doc in enumerate(context_docs[:5], 1):
                context_text += (
                    f"\n[Document {i}: {doc.filename} "
                    f"(similarity={doc.similarity_score:.2f})]\n"
                    f"{doc.content_preview}\n"
                )
            context_text += "--- End of Context ---\n"
            prompt_parts.append(f"<|context|>\n{context_text}")

        # Conversation history
        for msg in messages:
            if msg.role == MessageRole.USER:
                prompt_parts.append(f"<|user|>\n{msg.content}")
            elif msg.role == MessageRole.ASSISTANT:
                prompt_parts.append(f"<|assistant|>\n{msg.content}")
            elif msg.role == MessageRole.SYSTEM:
                prompt_parts.append(f"<|system|>\n{msg.content}")

        # Opening of the next assistant turn
        prompt_parts.append("<|assistant|>")

        return "\n".join(prompt_parts)

    # ------------------------------------------------------------------
    # Core generation
    # ------------------------------------------------------------------

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=4, max=10))
    async def generate(
        self,
        messages: List[ChatMessage],
        context_docs: Optional[List[SourceDocument]] = None,
        temperature: float = 0.3,
        max_tokens: int = 2048,
    ) -> Dict[str, Any]:
        """
        Generate a complete (non-streaming) response from IBM Granite.

        Returns a dict with keys: content, token_count, latency_ms, model_used.
        """
        start_time = time.monotonic()
        prompt = self._build_prompt(messages, context_docs)

        if self._model is None:
            # Fallback to local LLM
            llm = self._get_local_llm()
            if llm == "failed" or llm is None:
                await asyncio.sleep(0.3)
                mock_content = self._get_mock_response(
                    messages[-1].content if messages else "Hello"
                )
                return {
                    "content": mock_content,
                    "token_count": len(mock_content.split()),
                    "latency_ms": int((time.monotonic() - start_time) * 1000),
                    "model_used": "mock-granite-dev",
                }
            
            try:
                def _run_llm():
                    # For small local LLMs, we just use the raw prompt
                    res = llm(prompt, max_new_tokens=max_tokens, temperature=temperature, truncation=True)
                    return res[0]["generated_text"][len(prompt):].strip()
                
                content = await asyncio.to_thread(_run_llm)
                return {
                    "content": content,
                    "token_count": len(content.split()),
                    "latency_ms": int((time.monotonic() - start_time) * 1000),
                    "model_used": "local-smollm",
                }
            except Exception as e:
                log.error("Local LLM failed", error=str(e))
                mock_content = self._get_mock_response(messages[-1].content if messages else "Hello")
                return {
                    "content": mock_content,
                    "token_count": len(mock_content.split()),
                    "latency_ms": int((time.monotonic() - start_time) * 1000),
                    "model_used": "mock-granite-dev",
                }

        try:
            response = await asyncio.to_thread(
                self._model.generate,
                prompt=prompt,
                params={
                    "max_new_tokens": max_tokens,
                    "temperature": temperature,
                },
            )
            content = response["results"][0]["generated_text"].strip()
            token_count = response["results"][0].get("generated_token_count", 0)

            log.info(
                "Granite generation complete",
                tokens=token_count,
                latency_ms=int((time.monotonic() - start_time) * 1000),
            )
            return {
                "content": content,
                "token_count": token_count,
                "latency_ms": int((time.monotonic() - start_time) * 1000),
                "model_used": self.settings.GRANITE_MODEL_ID,
            }
        except Exception as e:
            log.error("Granite generation failed", error=str(e))
            raise

    # ------------------------------------------------------------------
    # Streaming generation
    # ------------------------------------------------------------------

    async def stream(
        self,
        messages: List[ChatMessage],
        context_docs: Optional[List[SourceDocument]] = None,
        temperature: float = 0.3,
        max_tokens: int = 2048,
    ) -> AsyncGenerator[str, None]:
        """
        Stream response tokens from IBM Granite.

        Yields raw text chunks suitable for SSE delivery.
        """
        prompt = self._build_prompt(messages, context_docs)

        if self._model is None:
            llm = self._get_local_llm()
            if llm == "failed" or llm is None:
                # Mock streaming — emit word-by-word with a small delay
                mock = self._get_mock_response(messages[-1].content if messages else "")
                words = mock.split()
                for i, word in enumerate(words):
                    yield word + (" " if i < len(words) - 1 else "")
                    await asyncio.sleep(0.04)
                return

            def _run_llm():
                res = llm(prompt, max_new_tokens=max_tokens, temperature=temperature, truncation=True)
                return res[0]["generated_text"][len(prompt):].strip()
            
            try:
                content = await asyncio.to_thread(_run_llm)
                words = content.split()
                for i, word in enumerate(words):
                    yield word + (" " if i < len(words) - 1 else "")
                    await asyncio.sleep(0.02)
            except Exception as e:
                log.error("Local LLM stream failed", error=str(e))
                yield "\n\n[Error: AI service temporarily unavailable. Please try again.]"
            return

        try:
            def _stream_sync():
                return self._model.generate_text_stream(
                    prompt=prompt,
                    params={
                        "max_new_tokens": max_tokens,
                        "temperature": temperature,
                    },
                )

            stream_iter = await asyncio.to_thread(_stream_sync)
            for chunk in stream_iter:
                if chunk:
                    yield chunk
        except Exception as e:
            log.error("Granite streaming failed", error=str(e))
            yield "\n\n[Error: AI service temporarily unavailable. Please try again.]"

    # ------------------------------------------------------------------
    # Specialised sustainability endpoints
    # ------------------------------------------------------------------

    async def generate_waste_analysis(self, request) -> Dict[str, Any]:
        """
        AI-powered waste analysis with structured classification and recommendations.

        Accepts a WasteAnalysisRequest and returns the generation result dict.
        """
        total_kg = (
            request.plastic_kg
            + request.paper_kg
            + request.food_kg
            + request.e_waste_kg
            + request.hazardous_kg
            + request.other_kg
        )
        campus_note = (
            f"\nCampus context: {request.campus_context}" if request.campus_context else ""
        )

        messages = [
            ChatMessage(
                role=MessageRole.USER,
                content=f"""Analyse this waste data for a campus facility (total: {total_kg:.1f} kg):{campus_note}

Waste breakdown:
- Plastic: {request.plastic_kg:.1f} kg
- Paper/Cardboard: {request.paper_kg:.1f} kg
- Food waste: {request.food_kg:.1f} kg
- E-waste: {request.e_waste_kg:.1f} kg
- Hazardous: {request.hazardous_kg:.1f} kg
- Other: {request.other_kg:.1f} kg

Please provide a comprehensive analysis as a structured JSON object with the following keys:
{{
  "classification": [
    {{ "category": "<name>", "weight_kg": <float>, "percentage": <float>, "confidence": <float 0-1> }}
  ],
  "disposal_methods": [
    {{ "category": "<name>", "method": "<method>", "steps": ["<step1>", "<step2>", "..."] }}
  ],
  "impact": {{
    "co2_saved_kg": <float>,
    "trees_equivalent": <float>,
    "landfill_diverted_kg": <float>
  }},
  "recycling_score": <integer 0-100>,
  "recommendations": [
    {{ "priority": "High|Medium|Low", "action": "<action>", "expected_improvement": "<metric>" }}
  ]
}}""",
            )
        ]
        return await self.generate(messages, temperature=0.2)

    async def generate_carbon_insights(self, request) -> Dict[str, Any]:
        """
        Generate AI-powered narrative insights for a monthly carbon footprint report.

        Accepts a CarbonInsightRequest and returns the generation result dict.
        """
        campus_note = f" for {request.campus_name}" if request.campus_name else ""
        messages = [
            ChatMessage(
                role=MessageRole.USER,
                content=f"""Provide sustainability insights for the campus carbon footprint report{campus_note} ({request.report_month}):

Carbon breakdown (CO2e):
  Total:       {request.total_carbon_kg:>10.1f} kg
  Electricity: {request.electricity_carbon_kg:>10.1f} kg  ({request.electricity_carbon_kg / max(request.total_carbon_kg, 1) * 100:.1f}%)
  Transport:   {request.transport_carbon_kg:>10.1f} kg  ({request.transport_carbon_kg / max(request.total_carbon_kg, 1) * 100:.1f}%)
  Waste:       {request.waste_carbon_kg:>10.1f} kg  ({request.waste_carbon_kg / max(request.total_carbon_kg, 1) * 100:.1f}%)
  Food:        {request.food_carbon_kg:>10.1f} kg  ({request.food_carbon_kg / max(request.total_carbon_kg, 1) * 100:.1f}%)
  Water:       {request.water_carbon_kg:>10.1f} kg  ({request.water_carbon_kg / max(request.total_carbon_kg, 1) * 100:.1f}%)

Generate a comprehensive sustainability report with:
1. **Executive Summary** — 2–3 impactful sentences for leadership
2. **Key Observations** — What stands out (highest emitter, anomalies)
3. **Prioritised Recommendations** (minimum 5, labelled High/Medium/Low impact)
   - Each must include: action, implementation timeline, estimated CO2 reduction
4. **SDG Alignment** — Which UN SDGs this carbon profile impacts and how
5. **Reduction Potential** — Estimated % reduction if top 3 recommendations are adopted

Be specific, data-driven, and avoid generic platitudes.""",
            )
        ]
        return await self.generate(messages, temperature=0.4)

    # ------------------------------------------------------------------
    # Mock responses (development only)
    # ------------------------------------------------------------------

    def _get_mock_response(self, query: str) -> str:
        """Return a realistic mock response for development without WatsonX credentials."""
        query_lower = query.lower()

        if "waste" in query_lower or "recycl" in query_lower:
            return (
                "## Waste Analysis — EcoVision AI\n\n"
                "Based on the waste data provided:\n\n"
                "### Classification\n"
                "- **Plastic** (High confidence: 0.92) — Recyclable category\n"
                "- **Paper/Cardboard** (High confidence: 0.95) — Recyclable category\n"
                "- **Food Waste** (High confidence: 0.89) — Compostable category\n\n"
                "### Environmental Impact\n"
                "- CO₂ saved through recycling: ~12.4 kg CO₂e\n"
                "- Equivalent trees preserved: 0.6 trees\n"
                "- Landfill diversion: 78%\n\n"
                "### Recycling Score: **72/100**\n\n"
                "### Top Recommendations\n"
                "1. **[High]** Separate food waste into dedicated composting bins — reduce landfill by 30%\n"
                "2. **[High]** Install colour-coded recycling stations — improve sorting accuracy by 25%\n"
                "3. **[Medium]** Partner with local e-waste recycler — divert 100% of electronics\n\n"
                "*Expected improvement: 15–20% increase in diversion rate within 3 months.*"
            )

        if "carbon" in query_lower or "emission" in query_lower or "footprint" in query_lower:
            return (
                "## Carbon Footprint Insights — EcoVision AI\n\n"
                "### Executive Summary\n"
                "Campus emissions this period are dominated by electricity consumption, "
                "representing an opportunity for significant reduction through renewable energy "
                "procurement and efficiency retrofits. Immediate action on the top two "
                "emitting categories could yield a 20–30% reduction within 12 months.\n\n"
                "### Key Observations\n"
                "- **Electricity** is the largest emitter — prioritise LED retrofits and HVAC optimisation\n"
                "- **Transport** emissions suggest high single-occupancy vehicle usage\n"
                "- **Food** carbon is elevated — cafeteria menu shift toward plant-based can help\n\n"
                "### Prioritised Recommendations\n"
                "1. **[High]** Install rooftop solar PV — target 25% renewable coverage; reduces electricity carbon by ~18%\n"
                "2. **[High]** Launch EV shuttle programme — reduces transport emissions by ~15%\n"
                "3. **[High]** Implement smart building HVAC controls — saves 12–18% energy\n"
                "4. **[Medium]** Plant-based Monday cafeteria initiative — reduces food carbon by ~8%\n"
                "5. **[Medium]** LED lighting campus-wide retrofit — 30–40% lighting energy reduction\n"
                "6. **[Low]** Low-flow water fixture installation — saves water heating energy\n\n"
                "### SDG Alignment\n"
                "- **SDG 7** (Clean Energy): Solar & efficiency measures\n"
                "- **SDG 11** (Sustainable Cities): Green transport\n"
                "- **SDG 12** (Responsible Consumption): Waste & food initiatives\n"
                "- **SDG 13** (Climate Action): Overall carbon reduction strategy\n\n"
                "### Reduction Potential\n"
                "Adopting top 3 recommendations: **estimated 28–35% CO₂e reduction** within 12 months.\n\n"
                "*[Source: EcoVision AI — GHG Protocol Campus Guidance, IPCC AR6 Mitigation Pathways]*"
            )

        # Generic sustainability response
        return (
            "## EcoVision AI Analysis\n\n"
            "Thank you for your sustainability query. Based on best practices for campus sustainability:\n\n"
            "### Key Recommendations\n\n"
            "**High Impact:**\n"
            "- Install LED lighting across all buildings (30–40% energy reduction)\n"
            "- Implement building automation systems for HVAC optimisation\n"
            "- Launch a green transportation subsidy programme\n\n"
            "**Medium Impact:**\n"
            "- Deploy solar panels on rooftops (potential 20% renewable energy coverage)\n"
            "- Implement a comprehensive recycling programme with clear bin labelling\n"
            "- Organise sustainability awareness campaigns for students\n\n"
            "**Low Impact:**\n"
            "- Switch to digital resources to reduce paper consumption\n"
            "- Install water-efficient fixtures in restrooms\n"
            "- Create a campus sustainability dashboard for transparency\n\n"
            "### SDG Alignment\n"
            "- **SDG 7**: Renewable energy installation supports affordable clean energy\n"
            "- **SDG 12**: Waste reduction aligns with responsible consumption\n"
            "- **SDG 13**: All measures contribute to climate action\n\n"
            "*[Source: EcoVision AI Knowledge Base — Campus Sustainability Best Practices]*\n\n"
            "Expected improvement: **15–25% reduction in carbon footprint** within 12 months of implementation."
        )
