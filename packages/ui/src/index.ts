import type { LanguageCode, LearningContextType } from "@simex/types";
export { resolveWaveStatus } from "@simex/types";

export const SIMEX_COLORS_LIGHT = {
  brandPrimary: "#4169E1",
  brandPrimaryDark: "#2948B8",
  brandAccent: "#8B5CF6",
  brandSoftViolet: "#A78BFA",
  semanticSuccess: "#16A36A",
  semanticWarning: "#D97706",
  semanticError: "#DC2626",
  bgCanvas: "#F7F8FC",
  bgSurface: "#FFFFFF",
  bgSurfaceElevated: "#F1F3F9",
  textPrimary: "#171A26",
  textSecondary: "#697386",
  borderSubtle: "#E5E8F0",
} as const;

export const SIMEX_COLORS_DARK = {
  brandPrimary: "#5B80F0",
  brandPrimaryDark: "#3B5ED6",
  brandAccent: "#A78BFA",
  brandSoftViolet: "#C4B5FD",
  semanticSuccess: "#22C55E",
  semanticWarning: "#F59E0B",
  semanticError: "#EF4444",
  bgCanvas: "#0E111A",
  bgSurface: "#161B28",
  bgSurfaceElevated: "#1F2638",
  textPrimary: "#F4F6FB",
  textSecondary: "#9CA6BA",
  borderSubtle: "#273046",
} as const;

export const SIMEX_TYPOGRAPHY = {
  displayFamily: "Manrope",
  bodyFamily: "Inter",
  devanagariFamily: "Noto Sans Devanagari",
  monoFamily: "JetBrains Mono",
  scale: {
    displayLg: { size: 36, lineHeight: 44, weight: 700 },
    headingLg: { size: 24, lineHeight: 32, weight: 700 },
    headingMd: { size: 20, lineHeight: 28, weight: 600 },
    bodyLg: { size: 16, lineHeight: 24, weight: 400 },
    bodyMd: { size: 14, lineHeight: 20, weight: 400 },
    hindiBodyMd: { size: 14, lineHeight: 22, weight: 400 },
    caption: { size: 12, lineHeight: 16, weight: 500 },
  },
} as const;

export const SIMEX_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 48,
} as const;

export const SIMEX_RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const SIMEX_TOUCH_TARGETS = {
  androidDp: 48,
  iosPt: 44,
  webPx: 40,
} as const;

export const SIMEX_BRAND = {
  name: "SIMEX AI",
  tagline: "Learn anything. Experience everything.",
} as const;

export function getThemeTokens(mode: "light" | "dark") {
  return {
    mode,
    colors: mode === "dark" ? SIMEX_COLORS_DARK : SIMEX_COLORS_LIGHT,
    typography: SIMEX_TYPOGRAPHY,
    spacing: SIMEX_SPACING,
    radii: SIMEX_RADII,
    touchTargets: SIMEX_TOUCH_TARGETS,
  };
}

export function formatContextBadgeLabel(contextType: LearningContextType, language: LanguageCode): string {
  const labels: Record<LearningContextType, { en: string; hi: string }> = {
    SCHOOL: { en: "School (Classes 8-10 CBSE)", hi: "स्कूल (कक्षा 8-10)" },
    COLLEGE: { en: "College (Eng Year 1)", hi: "कॉलेज (इंजीनियरिंग)" },
    PROFESSIONAL: { en: "Professional (Wave 2+)", hi: "प्रोफेशनल (आगामी)" },
  };
  return labels[contextType][language] ?? labels[contextType].en;
}

export const SIMEX_SPRINT2_COPY: Record<
  LanguageCode,
  {
    accountTitle: string;
    signInTab: string;
    registerTab: string;
    otpTab: string;
    contextSwitcherTitle: string;
    professionalEarlyAccess: string;
    guardianRequiredBanner: string;
    guardianVerifiedBanner: string;
    signOutButton: string;
  }
> = {
  en: {
    accountTitle: "Unified SIMEX AI Account",
    signInTab: "Password Sign In",
    registerTab: "Create Account",
    otpTab: "OTP Login",
    contextSwitcherTitle: "Active Learning Context",
    professionalEarlyAccess:
      "Professional upskilling is architecture-ready and launches in Wave 2 after School & College validation.",
    guardianRequiredBanner:
      "Guardian consent required for learners under 18 (DPDP Act readiness). Verify a parent or guardian contact.",
    guardianVerifiedBanner: "Guardian consent verified and logged in audit ledger.",
    signOutButton: "Sign Out",
  },
  hi: {
    accountTitle: "एकीकृत शिक्षण खाता",
    signInTab: "पासवर्ड से लॉगिन",
    registerTab: "नया खाता बनाएं",
    otpTab: "ओटीपी से लॉगिन",
    contextSwitcherTitle: "सक्रिय शिक्षण स्तर",
    professionalEarlyAccess:
      "प्रोफेशनल प्रशिक्षण मॉड्यूल अगले चरण में उपलब्ध होंगे; अभी स्कूल और कॉलेज पायलट सक्रिय हैं।",
    guardianRequiredBanner:
      "18 वर्ष से कम आयु के विद्यार्थियों के लिए अभिभावक सहमति आवश्यक है।",
    guardianVerifiedBanner: "अभिभावक सहमति सफलतापूर्वक दर्ज की गई है।",
    signOutButton: "लॉग आउट",
  },
};

export const SIMEX_SPRINT3_COPY: Record<
  LanguageCode,
  {
    homeGreetingPrefix: string;
    dailyGoalLabel: string;
    continueLearningTitle: string;
    subjectsTitle: string;
    exploreTitle: string;
    searchPlaceholder: string;
    immersiveTitle: string;
    recommendedTitle: string;
    recentActivityTitle: string;
    allSubjectsChip: string;
    enrollButton: string;
    enrolledBadge: string;
    viewChaptersButton: string;
    emptySearchTitle: string;
    emptyProfessionalTitle: string;
    emptyProfessionalBody: string;
  }
> = {
  en: {
    homeGreetingPrefix: "Namaste",
    dailyGoalLabel: "Daily Learning Goal",
    continueLearningTitle: "Continue Learning",
    subjectsTitle: "Subjects",
    exploreTitle: "Explore Wave 1 Catalog",
    searchPlaceholder: "Search heart, Ohm's law, cell, lens, gears...",
    immersiveTitle: "Featured 3D, AR & Virtual Labs",
    recommendedTitle: "Recommended For Your Level",
    recentActivityTitle: "Recent Activity",
    allSubjectsChip: "All Subjects",
    enrollButton: "Enroll Free",
    enrolledBadge: "Enrolled",
    viewChaptersButton: "Chapters & Lessons",
    emptySearchTitle: "No matching modules found — try another topic or clear filters.",
    emptyProfessionalTitle: "Professional Content Wave Launching Next",
    emptyProfessionalBody:
      "Wave 1 prioritizes Class 8-10 CBSE & 1st-Year Engineering. Switch context above to explore live modules now.",
  },
  hi: {
    homeGreetingPrefix: "नमस्ते",
    dailyGoalLabel: "दैनिक अध्ययन लक्ष्य",
    continueLearningTitle: "सीखना जारी रखें",
    subjectsTitle: "विषय",
    exploreTitle: "प्रमुख पाठ्यक्रम संग्रह",
    searchPlaceholder: "हृदय, ओम नियम, कोशिका, लेंस या गियर खोजें...",
    immersiveTitle: "प्रमुख त्रिविमीय और वर्चुअल प्रयोग",
    recommendedTitle: "आपके स्तर के अनुसार सुझाव",
    recentActivityTitle: "हाल की गतिविधि",
    allSubjectsChip: "सभी विषय",
    enrollButton: "निःशुल्क जुड़ें",
    enrolledBadge: "पंजीकृत",
    viewChaptersButton: "अध्याय और पाठ देखें",
    emptySearchTitle: "कोई मेल खाने वाला पाठ नहीं मिला — कृपया दूसरा विषय खोजें।",
    emptyProfessionalTitle: "प्रोफेशनल मॉड्यूल अगले चरण में आएंगे",
    emptyProfessionalBody:
      "प्रथम चरण में स्कूल व इंजीनियरिंग पाठ्यक्रम सक्रिय हैं। जीवंत मॉड्यूल देखने के लिए ऊपर स्तर बदलें।",
  },
};

export const SIMEX_SHADOWS = {
  softCard: "0 6px 18px -2px rgba(23, 26, 38, 0.07)",
  glowBlue: "0 8px 20px -4px rgba(65, 105, 225, 0.28)",
  glowViolet: "0 8px 20px -4px rgba(139, 92, 246, 0.28)",
} as const;

export const SIMEX_SPRINT4_COPY: Record<
  LanguageCode,
  {
    navHome: string;
    navExplore: string;
    navPlayer: string;
    navLabs: string;
    navAiTutor: string;
    navAccount: string;
    launch3dCta: string;
    componentOutlineTitle: string;
    layersTitle: string;
    resetView: string;
    playAnimation: string;
    pauseAnimation: string;
    saveProgress: string;
    stateSaved: string;
    tabExplain: string;
    tabExperiment: string;
    tabQuiz: string;
    arMobileNotice: string;
  }
> = {
  en: {
    navHome: "Home",
    navExplore: "Explore",
    navPlayer: "3D Workspace",
    navLabs: "Virtual Labs",
    navAiTutor: "AI Tutor",
    navAccount: "Profile",
    launch3dCta: "Open 3D Experience",
    componentOutlineTitle: "Component Tree",
    layersTitle: "Visible Layers",
    resetView: "Reset Camera",
    playAnimation: "Play Cycle",
    pauseAnimation: "Pause Cycle",
    saveProgress: "Save State",
    stateSaved: "Progress & camera saved",
    tabExplain: "Explain",
    tabExperiment: "Experiment",
    tabQuiz: "Quiz",
    arMobileNotice: "Markerless Desk AR runs on SIMEX AI Mobile (Android ARCore / iOS ARKit).",
  },
  hi: {
    navHome: "होम",
    navExplore: "खोजें",
    navPlayer: "त्रिविमीय कार्यक्षेत्र",
    navLabs: "वर्चुअल लैब",
    navAiTutor: "स्मार्ट ट्यूटर",
    navAccount: "प्रोफ़ाइल",
    launch3dCta: "त्रिविमीय अनुभव खोलें",
    componentOutlineTitle: "भाग सूची",
    layersTitle: "दृश्य परतें",
    resetView: "कैमरा रीसेट",
    playAnimation: "चक्र चलाएं",
    pauseAnimation: "रोकें",
    saveProgress: "प्रगति सहेजें",
    stateSaved: "प्रगति और दृश्य सहेजा गया",
    tabExplain: "समझें",
    tabExperiment: "प्रयोग",
    tabQuiz: "प्रश्नोत्तरी",
    arMobileNotice: "एआर मोड मोबाइल ऐप में समर्थित डिवाइस पर चलता है।",
  },
};

export const SIMEX_SPRINT5_COPY: Record<
  LanguageCode,
  {
    tutorTitle: string;
    tutorSubtitle: string;
    mockGatewayBadge: string;
    askPlaceholder: string;
    sendButton: string;
    streamingLabel: string;
    askAboutComponentPrefix: string;
    citationsTitle: string;
    toolsTitle: string;
    practiceButton: string;
    practiceBadge: string;
    newChatButton: string;
    conversationsTitle: string;
    emptyConversations: string;
    quotaLabel: string;
    quotaExhausted: string;
    signInPrompt: string;
    groundedDisclaimer: string;
    offlineNotice: string;
  }
> = {
  en: {
    tutorTitle: "SIMEX AI Tutor",
    tutorSubtitle: "Curriculum-grounded answers linked to your active 3D object, lesson & level.",
    mockGatewayBadge: "Local Mock Gateway · ₹0 Dev Mode (pgvector RAG Active)",
    askPlaceholder: "Ask about this 3D component, concept, or formula...",
    sendButton: "Ask AI",
    streamingLabel: "Thinking & checking approved references...",
    askAboutComponentPrefix: "Ask AI about",
    citationsTitle: "Approved References",
    toolsTitle: "Server Context Tools",
    practiceButton: "Generate Practice Quiz",
    practiceBadge: "AI-Generated Practice",
    newChatButton: "New Chat",
    conversationsTitle: "Recent Conversations",
    emptyConversations: "Start a grounded question to save your conversation history.",
    quotaLabel: "Daily AI Quota",
    quotaExhausted: "Daily free AI quota reached. Resets at midnight UTC.",
    signInPrompt: "Sign in to chat with the grounded AI Tutor and save conversation history.",
    groundedDisclaimer:
      "AI explains approved curriculum content and never invents scientific simulation readings.",
    offlineNotice: "AI Tutor unavailable right now — check apps/api on port 4000.",
  },
  hi: {
    tutorTitle: "स्मार्ट ट्यूटर",
    tutorSubtitle: "आपके सक्रिय पाठ, त्रिविमीय भाग और कक्षा स्तर से जुड़े प्रमाणित उत्तर।",
    mockGatewayBadge: "स्थानीय परीक्षण मोड · निःशुल्क विकास",
    askPlaceholder: "इस त्रिविमीय भाग, सिद्धांत या सूत्र के बारे में पूछें...",
    sendButton: "पूछें",
    streamingLabel: "प्रमाणित संदर्भ जांचे जा रहे हैं...",
    askAboutComponentPrefix: "इस भाग के बारे में पूछें:",
    citationsTitle: "प्रमाणित संदर्भ",
    toolsTitle: "उपयोग किए गए संदर्भ उपकरण",
    practiceButton: "अभ्यास प्रश्न बनाएं",
    practiceBadge: "अभ्यास प्रश्न",
    newChatButton: "नई बातचीत",
    conversationsTitle: "पिछली बातचीत",
    emptyConversations: "बातचीत सहेजने के लिए अपना पहला प्रश्न पूछें।",
    quotaLabel: "दैनिक प्रश्न सीमा",
    quotaExhausted: "आज की निःशुल्क प्रश्न सीमा समाप्त हो गई है।",
    signInPrompt: "ट्यूटर से बात करने और बातचीत सहेजने के लिए लॉगिन करें।",
    groundedDisclaimer:
      "यह ट्यूटर केवल प्रमाणित पाठ्यक्रम सामग्री समझाता है और वैज्ञानिक माप स्वयं नहीं गढ़ता।",
    offlineNotice: "अभी सर्वर से संपर्क नहीं हो सका — कृपया दोबारा प्रयास करें।",
  },
};

export const SIMEX_SPRINT6_COPY: Record<
  LanguageCode,
  {
    navProgress: string;
    quizTitle: string;
    submitQuiz: string;
    retakeQuiz: string;
    passedBadge: string;
    reviewNeededBadge: string;
    conceptFeedbackTitle: string;
    masteryTitle: string;
    masterySubtitle: string;
    overallMasteryLabel: string;
    attemptsLabel: string;
    averageScoreLabel: string;
    weakConceptsTitle: string;
    achievementsTitle: string;
    reopen3dButton: string;
    noAttemptsYet: string;
    voiceButton: string;
    voiceListening: string;
    speakReply: string;
    voiceUnsupported: string;
    imageUploadButton: string;
    imagePrivacyHint: string;
  }
> = {
  en: {
    navProgress: "Progress & Mastery",
    quizTitle: "Concept Mastery Quiz",
    submitQuiz: "Submit Answers",
    retakeQuiz: "Retake Quiz",
    passedBadge: "Passed",
    reviewNeededBadge: "Needs Review",
    conceptFeedbackTitle: "Concept-Level Feedback",
    masteryTitle: "Mastery & Achievements",
    masterySubtitle: "Track concept accuracy, revisit weak 3D structures, and unlock Wave 1 milestones.",
    overallMasteryLabel: "Overall Mastery",
    attemptsLabel: "Quizzes Attempted",
    averageScoreLabel: "Average Score",
    weakConceptsTitle: "Concepts To Revisit",
    achievementsTitle: "Achievements",
    reopen3dButton: "Re-open 3D Model",
    noAttemptsYet: "Complete a lesson quiz to unlock concept mastery insights.",
    voiceButton: "Voice",
    voiceListening: "Listening...",
    speakReply: "Speak",
    voiceUnsupported: "Voice input is unavailable in this browser — type your question instead.",
    imageUploadButton: "Photo Doubt",
    imagePrivacyHint: "JPEG/PNG/WebP ≤ 4MB. Avoid uploading identifiable faces. Metadata is stripped automatically.",
  },
  hi: {
    navProgress: "प्रगति और दक्षता",
    quizTitle: "संकल्पना दक्षता जांच",
    submitQuiz: "उत्तर जमा करें",
    retakeQuiz: "फिर से प्रयास करें",
    passedBadge: "उत्तीर्ण",
    reviewNeededBadge: "पुनरावृत्ति आवश्यक",
    conceptFeedbackTitle: "विषयवार प्रतिक्रिया",
    masteryTitle: "दक्षता और उपलब्धियाँ",
    masterySubtitle: "अपनी सटीकता देखें, कमजोर अवधारणाओं को दोहराएं और बैज प्राप्त करें।",
    overallMasteryLabel: "कुल दक्षता",
    attemptsLabel: "पूर्ण प्रश्नोत्तरी",
    averageScoreLabel: "औसत अंक",
    weakConceptsTitle: "दोहराने योग्य विषय",
    achievementsTitle: "उपलब्धियाँ",
    reopen3dButton: "त्रिविमीय मॉडल खोलें",
    noAttemptsYet: "दक्षता विश्लेषण देखने के लिए कोई भी पाठ प्रश्नोत्तरी हल करें।",
    voiceButton: "बोलें",
    voiceListening: "सुन रहे हैं...",
    speakReply: "सुनें",
    voiceUnsupported: "इस ब्राउज़र में बोलकर पूछने की सुविधा उपलब्ध नहीं है — कृपया लिखकर पूछें।",
    imageUploadButton: "चित्र प्रश्न",
    imagePrivacyHint: "कृपया चेहरों या निजी जानकारी वाली तस्वीर न भेजें। चित्र से अतिरिक्त डेटा हटा दिया जाता है।",
  },
};

export const SIMEX_SPRINT7_8_COPY: Record<
  LanguageCode,
  {
    viewInArButton: string;
    arIntroTitle: string;
    arIntroBody: string;
    arPrivacyBadge: string;
    allowCameraButton: string;
    denyCameraButton: string;
    permissionDeniedTitle: string;
    permissionDeniedBody: string;
    unsupportedTitle: string;
    unsupportedBody: string;
    scanningPrompt: string;
    readyToPlacePrompt: string;
    placedHint: string;
    lowLightCoaching: string;
    motionCoaching: string;
    featuresCoaching: string;
    trackingLostPrompt: string;
    resetPlacementButton: string;
    switchTo3dButton: string;
    finishArButton: string;
    webHandoffTitle: string;
    webHandoffBody: string;
  }
> = {
  en: {
    viewInArButton: "View in Desk AR",
    arIntroTitle: "Markerless AR Placement",
    arIntroBody: "Scan a flat, well-lit desk or floor to place and explore this model at real scale. No markers required.",
    arPrivacyBadge: "On-device tracking only · Camera frames are never uploaded",
    allowCameraButton: "Allow Camera & Check AR",
    denyCameraButton: "Not Now (Use 3D)",
    permissionDeniedTitle: "Camera Permission Needed",
    permissionDeniedBody: "Enable camera access in device settings for Desk AR, or continue smoothly in Interactive 3D mode.",
    unsupportedTitle: "AR Unavailable on This Device",
    unsupportedBody: "Your device does not report ARCore/ARKit support. SIMEX AI switches seamlessly to Interactive 3D mode.",
    scanningPrompt: "Move your phone slowly over a textured flat surface...",
    readyToPlacePrompt: "Surface detected! Tap to place the 3D model.",
    placedHint: "Pinch to scale, drag to rotate, and tap any component pin to ask AI.",
    lowLightCoaching: "Try brighter lighting so the surface stays clearly visible.",
    motionCoaching: "Move your phone slightly slower for steady tracking.",
    featuresCoaching: "Point at a patterned desk or book rather than a blank white surface.",
    trackingLostPrompt: "Tracking paused — hold steady to relocalize or reset placement.",
    resetPlacementButton: "Reset Position",
    switchTo3dButton: "Switch to 3D Mode",
    finishArButton: "Complete AR Session",
    webHandoffTitle: "Try on Your Desk with Mobile AR",
    webHandoffBody: "Open this exact lesson in SIMEX AI Mobile on an ARCore (Android) or ARKit (iOS) phone for markerless desk placement.",
  },
  hi: {
    viewInArButton: "डेस्क पर देखें",
    arIntroTitle: "बिना मार्कर वाला संवर्धित अनुभव",
    arIntroBody: "अच्छी रोशनी वाली समतल मेज़ को स्कैन करके इस मॉडल को वास्तविक आकार में देखें। किसी कार्ड की आवश्यकता नहीं है।",
    arPrivacyBadge: "केवल आपके फ़ोन पर प्रोसेसिंग · कैमरा वीडियो कभी अपलोड नहीं होता",
    allowCameraButton: "कैमरा अनुमति दें और जांचें",
    denyCameraButton: "अभी नहीं (सामान्य मॉडल)",
    permissionDeniedTitle: "कैमरा अनुमति आवश्यक है",
    permissionDeniedBody: "इस अनुभव के लिए सेटिंग्स में कैमरा अनुमति दें, या सामान्य त्रिविमीय मोड में पढ़ाई जारी रखें।",
    unsupportedTitle: "इस डिवाइस पर यह सुविधा उपलब्ध नहीं है",
    unsupportedBody: "आपका फ़ोन इस कैमरा ट्रैकिंग का समर्थन नहीं करता। आप बिना रुकावट सामान्य त्रिविमीय मॉडल देख सकते हैं।",
    scanningPrompt: "फ़ोन को समतल और साफ़ रोशनी वाली मेज़ पर धीरे-धीरे घुमाएं...",
    readyToPlacePrompt: "सतह मिल गई! मॉडल रखने के लिए टैप करें।",
    placedHint: "आकार बदलने के लिए पिंच करें, घुमाएं और किसी भी भाग को चुनकर ट्यूटर से पूछें।",
    lowLightCoaching: "बेहतर पहचान के लिए कमरे की रोशनी थोड़ी बढ़ाएं।",
    motionCoaching: "स्थिर चित्र के लिए फ़ोन को थोड़ा धीरे हिलाएं।",
    featuresCoaching: "बिल्कुल सादी सफेद सतह की बजाय किताब या मेज़ की ओर कैमरा करें।",
    trackingLostPrompt: "ट्रैकिंग रुक गई है — पुनः स्थिर करने के लिए फ़ोन रोकें या स्थान रीसेट करें।",
    resetPlacementButton: "स्थान रीसेट करें",
    switchTo3dButton: "सामान्य मॉडल पर जाएं",
    finishArButton: "सत्र पूर्ण करें",
    webHandoffTitle: "मोबाइल पर अपनी मेज़ पर देखें",
    webHandoffBody: "समर्थित मोबाइल फ़ोन पर यह पाठ खोलकर इस वैज्ञानिक मॉडल को अपने कमरे में रखकर समझें।",
  },
};

export const SIMEX_SPRINT9_COPY: Record<
  LanguageCode,
  {
    labsTitle: string;
    labsSubtitle: string;
    deterministicBadge: string;
    saveAndAskAiButton: string;
    saveRunButton: string;
    resetSlidersButton: string;
    observationTitle: string;
    safetyTitle: string;
    savedSessionsTitle: string;
  }
> = {
  en: {
    labsTitle: "Deterministic Virtual Labs",
    labsSubtitle: "Run validated Physics, Optics, Chemistry & Engineering simulations — AI explains outputs, never invents them.",
    deterministicBadge: "Authoritative Formula Engine · Server Verified",
    saveAndAskAiButton: "Save Run & Ask AI Tutor",
    saveRunButton: "Save Lab Run",
    resetSlidersButton: "Reset Defaults",
    observationTitle: "Observation Prompt",
    safetyTitle: "Physical Lab Safety Note",
    savedSessionsTitle: "Saved Lab Readings",
  },
  hi: {
    labsTitle: "निर्धारित वर्चुअल प्रयोगशालाएं",
    labsSubtitle: "भौतिकी, प्रकाशिकी, रसायन और अभियांत्रिकी के सटीक प्रयोग करें — ट्यूटर केवल प्रमाणित परिणाम समझाता है।",
    deterministicBadge: "प्रमाणित वैज्ञानिक सूत्र इंजन",
    saveAndAskAiButton: "माप सहेजें और ट्यूटर से पूछें",
    saveRunButton: "प्रयोग माप सहेजें",
    resetSlidersButton: "मान रीसेट करें",
    observationTitle: "अवलोकन प्रश्न",
    safetyTitle: "प्रयोगशाला सुरक्षा निर्देश",
    savedSessionsTitle: "सहेजे गए प्रयोग माप",
  },
};

export const SIMEX_SPRINT11_COPY: Record<
  LanguageCode,
  {
    navPlans: string;
    plansTitle: string;
    plansSubtitle: string;
    sandboxBadge: string;
    currentPlanBadge: string;
    activatePlanButton: string;
    cancelPlanButton: string;
    offlineTitle: string;
    offlineSubtitle: string;
    fetchManifestButton: string;
  }
> = {
  en: {
    navPlans: "Plans & Offline",
    plansTitle: "SIMEX AI Plans & Entitlements",
    plansSubtitle: "Proposed B2C pricing hypotheses (Free ₹0 · Plus ₹149/mo · Pro ₹299/mo). Server-verified only.",
    sandboxBadge: "Dev Sandbox Verification · ₹0 Real Charge",
    currentPlanBadge: "Active Plan",
    activatePlanButton: "Activate (Sandbox)",
    cancelPlanButton: "Cancel Renewal",
    offlineTitle: "Checksummed Offline 3D Packs",
    offlineSubtitle: "Verify SHA-256 GLB integrity and offline bundle limits before saving on low-bandwidth connections.",
    fetchManifestButton: "Inspect Offline Manifest",
  },
  hi: {
    navPlans: "योजनाएं और ऑफ़लाइन",
    plansTitle: "योजनाएं और सदस्यता अधिकार",
    plansSubtitle: "प्रस्तावित मासिक योजनाएं (निःशुल्क ₹0 · प्लस ₹149 · प्रो ₹299) — केवल सर्वर द्वारा सत्यापित।",
    sandboxBadge: "स्थानीय परीक्षण मोड · कोई वास्तविक शुल्क नहीं",
    currentPlanBadge: "सक्रिय योजना",
    activatePlanButton: "परीक्षण सक्रिय करें",
    cancelPlanButton: "नवीनीकरण रोकें",
    offlineTitle: "ऑफ़लाइन त्रिविमीय पैक",
    offlineSubtitle: "धीमे इंटरनेट पर सुरक्षित रूप से सहेजने के लिए फ़ाइल अखंडता जांचें।",
    fetchManifestButton: "ऑफ़लाइन सूची देखें",
  },
};
