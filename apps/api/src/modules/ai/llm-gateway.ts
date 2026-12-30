import { Injectable } from "@nestjs/common";
import type {
  AiCitation,
  AiModelTier,
  AiPracticeQuestion,
  AiProviderId,
  LanguageCode,
  LearningContextType,
} from "@simex/types";
import { computeLocalEmbedding } from "./embedding.util";

export interface NormalizedAiRequest {
  userQuestion: string;
  language: LanguageCode;
  contextType: LearningContextType;
  lessonTitle?: string | null;
  selectedComponent?: {
    componentId: string;
    title: string;
    summary: string;
  } | null;
  experimentState?: {
    simulationSlug: string;
    inputs: Record<string, number | string | boolean>;
    computedOutputs: Record<string, number | string>;
  } | null;
  retrievedChunks: Array<{
    citation: AiCitation;
    chunkText: string;
  }>;
  modelTier: AiModelTier;
}

export interface NormalizedAiOutput {
  provider: AiProviderId;
  modelId: string;
  text: string;
  promptTokens: number;
  completionTokens: number;
}

export interface LlmGatewayPort {
  readonly providerId: AiProviderId;
  embedTexts(texts: string[], dimensions?: number): Promise<number[][]>;
  generateAnswer(req: NormalizedAiRequest): Promise<NormalizedAiOutput>;
  streamAnswer(req: NormalizedAiRequest): AsyncIterable<{ token: string; modelId: string }>;
  generatePractice(req: NormalizedAiRequest, count: number): Promise<AiPracticeQuestion[]>;
}

const MUTATION_INTENT_RE =
  /(change|set|increase|decrease|turn)\s+(the\s+)?(voltage|resistance|current|speed|bpm|slider|value)|वोल्टेज|प्रतिरोध\s*(बदल|कर)/i;

@Injectable()
export class MockLlmGateway implements LlmGatewayPort {
  readonly providerId: AiProviderId = "mock";
  private readonly defaultModelId = "simex-local-rag-v1";

  async embedTexts(texts: string[], dimensions = 1536): Promise<number[][]> {
    return texts.map((text) => computeLocalEmbedding(text, dimensions));
  }

  private buildGroundedResponse(req: NormalizedAiRequest): string {
    const isHi = req.language === "hi";
    const lines: string[] = [];

    // Enforce deterministic Virtual Lab boundary: AI explains verified readings and never mutates or invents outputs.
    if (MUTATION_INTENT_RE.test(req.userQuestion)) {
      lines.push(
        isHi
          ? "सुरक्षित वैज्ञानिक नियम: मैं वर्चुअल लैब के मान स्वयं नहीं बदल सकता और न ही काल्पनिक माप बना सकता हूँ। कृपया लैब में स्लाइडर समायोजित करें ताकि सटीक परिणाम इंजन द्वारा गणना किए जा सकें।"
          : "Deterministic Lab Boundary: I cannot mutate simulation controls or invent measurements. Please adjust the slider in the Virtual Lab so the validated engine computes the exact output."
      );
    }

    if (req.experimentState) {
      const inputsSummary = Object.entries(req.experimentState.inputs)
        .map(([k, v]) => `${k}=${v}`)
        .join(", ");
      const outputsSummary = Object.entries(req.experimentState.computedOutputs)
        .map(([k, v]) => `${k}=${v}`)
        .join(", ");
      lines.push(
        isHi
          ? `सक्रिय प्रयोग (${req.experimentState.simulationSlug}) के प्रमाणित मान: इनपुट (${inputsSummary}) → परिणाम (${outputsSummary})।`
          : `Active validated lab readings (${req.experimentState.simulationSlug}): inputs (${inputsSummary}) → outputs (${outputsSummary}).`
      );
    }

    if (req.selectedComponent) {
      lines.push(
        isHi
          ? `चयनित त्रिविमीय भाग — ${req.selectedComponent.title}: ${req.selectedComponent.summary}`
          : `Selected 3D Component — ${req.selectedComponent.title}: ${req.selectedComponent.summary}`
      );
    }

    if (req.retrievedChunks.length > 0) {
      const top = req.retrievedChunks[0]!;
      lines.push(
        isHi
          ? `प्रमाणित पाठ्यक्रम व्याख्या (${top.citation.title}): ${top.chunkText}`
          : `Grounded Explanation [${top.citation.title}]: ${top.chunkText}`
      );

      if (req.retrievedChunks.length > 1) {
        const secondary = req.retrievedChunks[1]!;
        lines.push(
          isHi
            ? `संबंधित बिंदु [${secondary.citation.title}]: ${secondary.chunkText}`
            : `Related Context [${secondary.citation.title}]: ${secondary.chunkText}`
        );
      }
    } else {
      lines.push(
        isHi
          ? "यह प्रश्न वर्तमान में स्वीकृत वेव 1 पाठ्यक्रम सामग्री में नहीं मिला। कृपया पाठ में शामिल किसी भाग (जैसे बायाँ निलय, महाधमनी, केंद्रक, विद्युत मोटर या ओम का नियम) से संबंधित प्रश्न पूछें।"
          : "I could not find this exact topic in the currently approved Wave 1 curriculum chunks. Try asking about an active 3D component (such as Left Ventricle, Aortic Arch, Nucleus, Commutator, or Ohm's Law)."
      );
    }

    const levelNudge =
      req.contextType === "SCHOOL"
        ? isHi
          ? "अगला कदम: मॉडल को घुमाकर संबंधित परत को छिपाकर/दिखाकर देखें और नीचे दिए अभ्यास प्रश्न हल करें।"
          : "Next Step: Rotate the 3D model, toggle the matching layer, and try a quick concept check before moving on."
        : isHi
        ? "इंजीनियरिंग संकेत: मुख्य चरों का अनुपात नोट करें और गणना को लैब स्लाइडर से सत्यापित करें।"
        : "Engineering Tip: Track how the governing ratio scales and verify every numerical change inside the deterministic lab.";
    lines.push(levelNudge);

    return lines.join("\n\n");
  }

  async generateAnswer(req: NormalizedAiRequest): Promise<NormalizedAiOutput> {
    const text = this.buildGroundedResponse(req);
    const promptTokens = Math.max(
      24,
      Math.ceil(
        (req.userQuestion.length + req.retrievedChunks.reduce((acc, c) => acc + c.chunkText.length, 0)) / 4
      )
    );
    const completionTokens = Math.max(16, Math.ceil(text.length / 4));
    return {
      provider: this.providerId,
      modelId: this.defaultModelId,
      text,
      promptTokens,
      completionTokens,
    };
  }

  async *streamAnswer(req: NormalizedAiRequest): AsyncIterable<{ token: string; modelId: string }> {
    const text = this.buildGroundedResponse(req);
    const words = text.split(/(\s+)/);
    for (let i = 0; i < words.length; i += 2) {
      const chunk = `${words[i] ?? ""}${words[i + 1] ?? ""}`;
      if (chunk.length > 0) {
        yield { token: chunk, modelId: this.defaultModelId };
        await new Promise((resolve) => setTimeout(resolve, 12));
      }
    }
  }

  async generatePractice(req: NormalizedAiRequest, count: number): Promise<AiPracticeQuestion[]> {
    const isHi = req.language === "hi";
    const subjectTitle =
      req.selectedComponent?.title ?? req.retrievedChunks[0]?.citation.title ?? req.lessonTitle ?? "Core Concept";
    const correctSummary =
      req.selectedComponent?.summary ??
      req.retrievedChunks[0]?.chunkText ??
      (isHi
        ? "सक्रिय पाठ में दर्शाई गई मुख्य वैज्ञानिक भूमिका।"
        : "Primary scientific role demonstrated by the active 3D assembly.");

    const q1: AiPracticeQuestion = {
      id: `ai-pq-${Date.now()}-1`,
      question: isHi
        ? `${subjectTitle} के संबंध में निम्न में से कौन-सा कथन सही है?`
        : `Which statement accurately describes ${subjectTitle}?`,
      options: isHi
        ? [
            correctSummary,
            "यह केवल बाहरी सजावटी आवरण है जिसका कोई सक्रिय कार्य नहीं होता।",
            "यह बिना किसी ऊर्जा या बल के विपरीत प्रवाह उत्पन्न करता है।",
            "उपरोक्त में से कोई नहीं।",
          ]
        : [
            correctSummary,
            "It only acts as passive outer decoration with no functional role.",
            "It reverses physical conservation laws during normal operation.",
            "None of the above statements apply.",
          ],
      correctIndex: 0,
      explanation: isHi
        ? `प्रमाणित व्याख्या: ${correctSummary}`
        : `Grounded explanation: ${correctSummary}`,
      label: "AI-Generated Practice",
    };

    const q2: AiPracticeQuestion = {
      id: `ai-pq-${Date.now()}-2`,
      question: isHi
        ? `इस मॉडल (${this.experienceSlugHint(req)}) में सटीक वैज्ञानिक माप कैसे सत्यापित किए जाते हैं?`
        : `How should exact numerical outputs be verified while studying ${subjectTitle}?`,
      options: isHi
        ? [
            "निर्धारित वर्चुअल लैब/सिमुलेशन इंजन के माध्यम से।",
            "एआई से बिना गणना के काल्पनिक संख्या पूछकर।",
            "केवल अनुमान लगाकर।",
            "संदर्भों की अनदेखी करके।",
          ]
        : [
            "Using the deterministic Virtual Lab simulation engine.",
            "Asking the AI Tutor to guess readings without running calculations.",
            "Ignoring units and textbook boundary conditions.",
            "Disabling all component labels.",
          ],
      correctIndex: 0,
      explanation: isHi
        ? "SIMEX AI में वैज्ञानिक गणनाएँ हमेशा निर्धारित सिमुलेशन द्वारा की जाती हैं; ट्यूटर केवल परिणाम समझाता है।"
        : "In SIMEX AI, calculations always run in the deterministic simulation engine; AI explains those verified outputs.",
      label: "AI-Generated Practice",
    };

    return [q1, q2].slice(0, Math.max(1, Math.min(3, count)));
  }

  private experienceSlugHint(req: NormalizedAiRequest): string {
    return req.retrievedChunks[0]?.citation.experienceSlug ?? "3D";
  }
}
