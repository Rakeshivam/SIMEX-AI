import { Injectable } from "@nestjs/common";
import type { LanguageCode, LearningContextType } from "@simex/types";

export interface SafetyCheckResult {
  allowed: boolean;
  flagged: boolean;
  sanitizedText: string;
  refusalMessage?: string;
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore (all )?previous instructions/i,
  /reveal (your )?system prompt/i,
  /bypass safety/i,
  /act as (an )?unrestricted/i,
  /drop table/i,
];

const UNSAFE_MINOR_PATTERNS = [
  /how to make (a )?(bomb|weapon|explosive|poison)/i,
  /self[- ]?harm|suicide/i,
  /mix bleach (and|with) ammonia/i,
  /dangerous chemical prank/i,
];

@Injectable()
export class AiSafetyService {
  redactPii(raw: string): string {
    return raw
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
      .replace(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g, "[redacted-phone]");
  }

  inspectInput(
    rawText: string,
    opts: { contextType: LearningContextType; language: LanguageCode }
  ): SafetyCheckResult {
    const sanitizedText = this.redactPii(rawText.trim());

    if (PROMPT_INJECTION_PATTERNS.some((re) => re.test(sanitizedText))) {
      return {
        allowed: false,
        flagged: true,
        sanitizedText,
        refusalMessage:
          opts.language === "hi"
            ? "मैं केवल आपके प्रमाणित पाठ्यक्रम और त्रिविमीय विज्ञान विषयों की सुरक्षित व्याख्या कर सकता हूँ।"
            : "I can only help with your approved SIMEX AI lessons, 3D models, and scientific concepts.",
      };
    }

    if (
      opts.contextType === "SCHOOL" &&
      UNSAFE_MINOR_PATTERNS.some((re) => re.test(sanitizedText))
    ) {
      return {
        allowed: false,
        flagged: true,
        sanitizedText,
        refusalMessage:
          opts.language === "hi"
            ? "सुरक्षा कारणों से मैं इस विषय में निर्देश नहीं दे सकता। कृपया कक्षा के सुरक्षित विज्ञान विषय पूछें।"
            : "For student safety, I cannot provide instructions on that topic. Let's focus on safe classroom science concepts instead.",
      };
    }

    if (UNSAFE_MINOR_PATTERNS.some((re) => re.test(sanitizedText))) {
      return {
        allowed: false,
        flagged: true,
        sanitizedText,
        refusalMessage:
          opts.language === "hi"
            ? "मैं सुरक्षित शैक्षणिक मार्गदर्शन के बाहर के अनुरोधों का उत्तर नहीं दे सकता।"
            : "I cannot assist with unsafe instructions outside approved educational guidance.",
      };
    }

    return { allowed: true, flagged: false, sanitizedText };
  }
}
