import type { SubscriptionTier } from "@simex/types";

export interface Wave1PlanSeed {
  code: SubscriptionTier;
  titleI18n: { en: string; hi: string };
  descriptionI18n: { en: string; hi: string };
  priceInrMonthly: number;
  dailyAiQuota: number;
  offlineDownloadLimit: number;
  featuresI18n: { en: string[]; hi: string[] };
  sortOrder: number;
}

export const WAVE_1_PLANS_SEED: Wave1PlanSeed[] = [
  {
    code: "FREE",
    titleI18n: { en: "Free Explorer", hi: "निःशुल्क एक्सप्लोरर" },
    descriptionI18n: {
      en: "Start exploring Wave 1 CBSE & Engineering 3D lessons with daily AI Tutor access.",
      hi: "वेव 1 के प्रमुख त्रिविमीय पाठ और दैनिक ट्यूटर सहायता निःशुल्क शुरू करें।",
    },
    priceInrMonthly: 0,
    dailyAiQuota: 20,
    offlineDownloadLimit: 2,
    featuresI18n: {
      en: [
        "Selected Wave 1 3D & Desk AR lessons",
        "20 grounded AI Tutor questions / day",
        "Core deterministic Virtual Labs",
        "Up to 2 offline 3D lesson packs",
      ],
      hi: [
        "चयनित त्रिविमीय और डेस्क एआर पाठ",
        "प्रतिदिन 20 प्रमाणित ट्यूटर प्रश्न",
        "मुख्य वर्चुअल प्रयोगशालाएं",
        "अधिकतम 2 ऑफ़लाइन पाठ पैक",
      ],
    },
    sortOrder: 1,
  },
  {
    code: "PLUS",
    titleI18n: { en: "SIMEX Plus", hi: "सिमेक्स प्लस" },
    descriptionI18n: {
      en: "Unlock the full Wave 1 library, higher AI Tutor usage, and offline exam prep.",
      hi: "संपूर्ण वेव 1 पुस्तकालय, अधिक ट्यूटर सीमा और ऑफ़लाइन अध्ययन पैक।",
    },
    priceInrMonthly: 149,
    dailyAiQuota: 100,
    offlineDownloadLimit: 12,
    featuresI18n: {
      en: [
        "Full Class 8–10 CBSE & Eng Year 1 3D/AR library",
        "100 grounded AI Tutor questions / day",
        "All 5 deterministic Virtual Labs with saved history",
        "Up to 12 checksummed offline 3D packs",
      ],
      hi: [
        "कक्षा 8–10 और इंजीनियरिंग प्रथम वर्ष की संपूर्ण सामग्री",
        "प्रतिदिन 100 प्रमाणित ट्यूटर प्रश्न",
        "सभी 5 वर्चुअल प्रयोगशालाएं व सहेजा इतिहास",
        "अधिकतम 12 ऑफ़लाइन पाठ पैक",
      ],
    },
    sortOrder: 2,
  },
  {
    code: "PRO",
    titleI18n: { en: "SIMEX Pro", hi: "सिमेक्स प्रो" },
    descriptionI18n: {
      en: "Maximum AI depth, voice/image priority, full concept mastery analytics & unlimited offline packs.",
      hi: "अधिकतम ट्यूटर सीमा, वॉयस/चित्र प्राथमिकता और पूर्ण दक्षता विश्लेषण।",
    },
    priceInrMonthly: 299,
    dailyAiQuota: 300,
    offlineDownloadLimit: 50,
    featuresI18n: {
      en: [
        "Everything in Plus + priority studio HD 3D assets",
        "300 grounded AI Tutor questions / day",
        "Voice & Image Doubt priority processing",
        "Up to 50 offline 3D & lab bundles",
      ],
      hi: [
        "प्लस की सभी सुविधाएं और उच्च गुणवत्ता मॉडल",
        "प्रतिदिन 300 प्रमाणित ट्यूटर प्रश्न",
        "बोलकर व चित्र से पूछने की प्राथमिकता",
        "अधिकतम 50 ऑफ़लाइन पाठ पैक",
      ],
    },
    sortOrder: 3,
  },
];
