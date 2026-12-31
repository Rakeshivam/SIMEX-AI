import type { DifficultyLevel, LearningContextType } from "@simex/types";

export interface Wave1QuestionSeed {
  questionKey: string;
  conceptKey: string;
  conceptLabelI18n: { en: string; hi: string };
  questionType: "MCQ" | "TRUE_FALSE";
  promptI18n: { en: string; hi: string };
  optionsI18n: Array<{ en: string; hi: string }>;
  correctIndex: number;
  explanationI18n: { en: string; hi: string };
  difficulty: DifficultyLevel;
}

export interface Wave1AssessmentSeed {
  slug: string;
  lessonSlug: string | null;
  experienceSlug: string | null;
  subjectSlug: string;
  contextType: LearningContextType;
  assessmentType: "LESSON_QUIZ" | "CHAPTER_CHECK" | "DIAGNOSTIC";
  titleI18n: { en: string; hi: string };
  descriptionI18n: { en: string; hi: string };
  passingPercent: number;
  estimatedMinutes: number;
  questions: Wave1QuestionSeed[];
}

export const WAVE_1_ASSESSMENTS_SEED: Wave1AssessmentSeed[] = [
  {
    slug: "human-heart-quiz",
    lessonSlug: "human-heart-chambers",
    experienceSlug: "human-heart-cutaway",
    subjectSlug: "biology",
    contextType: "SCHOOL",
    assessmentType: "LESSON_QUIZ",
    titleI18n: {
      en: "Human Heart & Double Circulation Check",
      hi: "मानव हृदय और दोहरा परिसंचरण जांच",
    },
    descriptionI18n: {
      en: "Verify mastery of cardiac chambers, valves, and systemic arterial pressure.",
      hi: "हृदय कक्षों, कपाटों और महाधमनी दाब की समझ परखें।",
    },
    passingPercent: 60,
    estimatedMinutes: 5,
    questions: [
      {
        questionKey: "q1-left-ventricle-wall",
        conceptKey: "left_ventricle",
        conceptLabelI18n: { en: "Left Ventricle Wall", hi: "बाएँ निलय की दीवार" },
        questionType: "MCQ",
        promptI18n: {
          en: "Which cardiac chamber has the thickest muscular wall and why?",
          hi: "किस हृदय कक्ष की मांसल दीवार सबसे मोटी होती है और क्यों?",
        },
        optionsI18n: [
          { en: "Left ventricle — pumps oxygenated blood to the entire body", hi: "बायाँ निलय — पूरे शरीर में ऑक्सीजन युक्त रक्त पंप करता है" },
          { en: "Right atrium — stores deoxygenated blood from lungs", hi: "दायाँ अलिंद — फेफड़ों से रक्त संग्रहित करता है" },
          { en: "Right ventricle — sends blood only to the brain", hi: "दायाँ निलय — केवल मस्तिष्क को रक्त भेजता है" },
          { en: "Left atrium — prevents valve closure", hi: "बायाँ अलिंद — कपाट बंद होने से रोकता है" },
        ],
        correctIndex: 0,
        explanationI18n: {
          en: "The left ventricle drives systemic circulation through the aortic arch under high pressure.",
          hi: "बायाँ निलय उच्च दाब से महाधमनी के माध्यम से संपूर्ण शरीर में रक्त पंप करता है।",
        },
        difficulty: "BEGINNER",
      },
      {
        questionKey: "q2-bicuspid-valve",
        conceptKey: "bicuspid_valve",
        conceptLabelI18n: { en: "Bicuspid Valve Action", hi: "द्विवलनी कपाट का कार्य" },
        questionType: "MCQ",
        promptI18n: {
          en: "What is the primary role of the bicuspid (mitral) valve during ventricular systole?",
          hi: "निलय संकुचन के दौरान द्विवलनी कपाट का मुख्य कार्य क्या है?",
        },
        optionsI18n: [
          { en: "Mixes oxygenated and deoxygenated blood", hi: "दोनों प्रकार के रक्त को मिलाता है" },
          { en: "Prevents blood backflow into the left atrium", hi: "बाएँ अलिंद में रक्त की उलटी गति रोकता है" },
          { en: "Produces red blood cells", hi: "लाल रक्त कणिकाएँ बनाता है" },
          { en: "Lowers blood oxygen", hi: "रक्त में ऑक्सीजन घटाता है" },
        ],
        correctIndex: 1,
        explanationI18n: {
          en: "It acts as a one-way check valve so systolic pressure pushes blood forward into the aorta.",
          hi: "यह एकतरफ़ा कपाट है जो रक्त को वापस बाएँ अलिंद में जाने से रोकता है।",
        },
        difficulty: "BEGINNER",
      },
      {
        questionKey: "q3-double-circulation",
        conceptKey: "double_circulation",
        conceptLabelI18n: { en: "Double Circulation", hi: "दोहरा परिसंचरण" },
        questionType: "TRUE_FALSE",
        promptI18n: {
          en: "True or False: In humans, blood passes through the heart twice during one complete cycle of the body.",
          hi: "सत्य या असत्य: मानव में शरीर के एक पूर्ण चक्र के दौरान रक्त दो बार हृदय से गुजरता है।",
        },
        optionsI18n: [
          { en: "True", hi: "सत्य" },
          { en: "False", hi: "असत्य" },
        ],
        correctIndex: 0,
        explanationI18n: {
          en: "Pulmonary circulation (heart ↔ lungs) and systemic circulation (heart ↔ body) keep blood separated.",
          hi: "फुफ्फुसीय और दैहिक परिसंचरण के कारण रक्त दो बार हृदय से गुजरता है।",
        },
        difficulty: "BEGINNER",
      },
    ],
  },
  {
    slug: "eukaryotic-cell-quiz",
    lessonSlug: "eukaryotic-cell-compare",
    experienceSlug: "eukaryotic-cell-compare",
    subjectSlug: "biology",
    contextType: "SCHOOL",
    assessmentType: "LESSON_QUIZ",
    titleI18n: { en: "Cell Organelles Mastery Quiz", hi: "कोशिका अंगक दक्षता जांच" },
    descriptionI18n: {
      en: "Test animal vs plant cell organelle functions including nucleus, mitochondria, and chloroplasts.",
      hi: "केंद्रक, माइटोकॉन्ड्रिया और हरितलवक की भूमिका का परीक्षण करें।",
    },
    passingPercent: 60,
    estimatedMinutes: 4,
    questions: [
      {
        questionKey: "q1-atp-mitochondria",
        conceptKey: "mitochondria_atp",
        conceptLabelI18n: { en: "Mitochondria ATP", hi: "माइटोकॉन्ड्रिया ऊर्जा निर्माण" },
        questionType: "MCQ",
        promptI18n: {
          en: "Which organelle synthesizes ATP during cellular respiration?",
          hi: "कोशिकीय श्वसन के दौरान एटीपी ऊर्जा कौन-सा अंगक बनाता है?",
        },
        optionsI18n: [
          { en: "Mitochondria", hi: "माइटोकॉन्ड्रिया" },
          { en: "Cell wall", hi: "कोशिका भित्ति" },
          { en: "Vacuole", hi: "रसधानी" },
          { en: "Ribosome pore", hi: "राइबोसोम छिद्र" },
        ],
        correctIndex: 0,
        explanationI18n: {
          en: "Mitochondria are known as the powerhouse of the cell because they generate usable ATP energy.",
          hi: "माइटोकॉन्ड्रिया को कोशिका का ऊर्जा गृह कहा जाता है।",
        },
        difficulty: "BEGINNER",
      },
      {
        questionKey: "q2-chloroplast-plant",
        conceptKey: "chloroplast_photosynthesis",
        conceptLabelI18n: { en: "Chloroplast & Plants", hi: "हरितलवक व पादप कोशिका" },
        questionType: "MCQ",
        promptI18n: {
          en: "Which structure is present in plant cells for photosynthesis but absent in animal cells?",
          hi: "कौन-सी संरचना प्रकाश-संश्लेषण के लिए केवल पादप कोशिका में होती है?",
        },
        optionsI18n: [
          { en: "Nucleus", hi: "केंद्रक" },
          { en: "Chloroplast", hi: "हरितलवक" },
          { en: "Plasma membrane", hi: "कोशिका झिल्ली" },
          { en: "Cytoplasm", hi: "कोशिकाद्रव्य" },
        ],
        correctIndex: 1,
        explanationI18n: {
          en: "Chloroplasts contain chlorophyll pigments that absorb light energy for photosynthesis.",
          hi: "हरितलवक में पर्णहरित होता है जो प्रकाश-संश्लेषण करता है।",
        },
        difficulty: "BEGINNER",
      },
    ],
  },
  {
    slug: "mensuration-solids-quiz",
    lessonSlug: "mensuration-solids-3d",
    experienceSlug: "mensuration-solids-3d",
    subjectSlug: "mathematics",
    contextType: "SCHOOL",
    assessmentType: "LESSON_QUIZ",
    titleI18n: { en: "3D Mensuration Volume Quiz", hi: "ठोस क्षेत्रमिति आयतन जांच" },
    descriptionI18n: {
      en: "Compare cone and cylinder volume and curved surface area relations.",
      hi: "शंकु और बेलन के आयतन तथा वक्र पृष्ठ के संबंध की जांच करें।",
    },
    passingPercent: 60,
    estimatedMinutes: 4,
    questions: [
      {
        questionKey: "q1-cone-cylinder-ratio",
        conceptKey: "cone_cylinder_ratio",
        conceptLabelI18n: { en: "Cone vs Cylinder Ratio", hi: "शंकु व बेलन आयतन अनुपात" },
        questionType: "MCQ",
        promptI18n: {
          en: "If a cone and cylinder share identical radius r and height h, the cone's volume is:",
          hi: "समान त्रिज्या और ऊँचाई वाले बेलन की तुलना में शंकु का आयतन कितना होता है?",
        },
        optionsI18n: [
          { en: "One-third (1/3) of the cylinder's volume", hi: "बेलन के आयतन का एक-तिहाई (1/3)" },
          { en: "Equal to the cylinder's volume", hi: "बेलन के आयतन के बराबर" },
          { en: "Double the cylinder's volume", hi: "बेलन के आयतन का दोगुना" },
          { en: "Half of the cylinder's volume", hi: "बेलन के आयतन का आधा" },
        ],
        correctIndex: 0,
        explanationI18n: {
          en: "V_cone = (1/3)πr²h while V_cylinder = πr²h.",
          hi: "शंकु का आयतन (1/3)πr²h और बेलन का πr²h होता है।",
        },
        difficulty: "INTERMEDIATE",
      },
      {
        questionKey: "q2-cylinder-csa",
        conceptKey: "cylinder_surface_area",
        conceptLabelI18n: { en: "Cylinder Curved Surface Area", hi: "बेलन का वक्र पृष्ठीय क्षेत्रफल" },
        questionType: "MCQ",
        promptI18n: {
          en: "What is the formula for the curved surface area (CSA) of a right circular cylinder?",
          hi: "लंब वृत्तीय बेलन के वक्र पृष्ठीय क्षेत्रफल का सूत्र क्या है?",
        },
        optionsI18n: [
          { en: "πr²h", hi: "πr²h" },
          { en: "2πrh", hi: "2πrh" },
          { en: "4πr²", hi: "4πr²" },
          { en: "2πr(r + h)", hi: "2πr(r + h)" },
        ],
        correctIndex: 1,
        explanationI18n: {
          en: "Unrolling the curved wall creates a rectangle of width 2πr and height h, giving area 2πrh.",
          hi: "वक्र सतह को खोलने पर 2πr × h का आयत मिलता है।",
        },
        difficulty: "BEGINNER",
      },
    ],
  },
  {
    slug: "ohms-law-quiz",
    lessonSlug: "eng-dc-power-transfer-lab",
    experienceSlug: "electric-motor-cutaway",
    subjectSlug: "physics",
    contextType: "COLLEGE",
    assessmentType: "LESSON_QUIZ",
    titleI18n: { en: "Ohm's Law & DC Power Check", hi: "ओम नियम और दिष्ट शक्ति जांच" },
    descriptionI18n: {
      en: "Assess engineering physics mastery across voltage-current-resistance scaling and DC motor commutation.",
      hi: "विभवांतर, धारा, प्रतिरोध तथा दिकपरिवर्तक की समझ परखें।",
    },
    passingPercent: 60,
    estimatedMinutes: 5,
    questions: [
      {
        questionKey: "q1-ohms-scaling",
        conceptKey: "ohms_law_vi",
        conceptLabelI18n: { en: "Ohm's Law Relation", hi: "ओम का नियम संबंध" },
        questionType: "MCQ",
        promptI18n: {
          en: "For V = 12 V across R = 4 Ω at constant temperature, what is the current I?",
          hi: "नियत तापमान पर V = 12 V और R = 4 Ω के लिए धारा I का मान क्या होगा?",
        },
        optionsI18n: [
          { en: "3.0 A", hi: "3.0 A" },
          { en: "48.0 A", hi: "48.0 A" },
          { en: "0.33 A", hi: "0.33 A" },
          { en: "8.0 A", hi: "8.0 A" },
        ],
        correctIndex: 0,
        explanationI18n: {
          en: "By Ohm's Law, I = V / R = 12 / 4 = 3.0 A.",
          hi: "ओम के नियम से I = V / R = 12 / 4 = 3.0 A।",
        },
        difficulty: "INTERMEDIATE",
      },
      {
        questionKey: "q2-commutator",
        conceptKey: "split_ring_commutator",
        conceptLabelI18n: { en: "Split-Ring Commutator", hi: "विभक्त वलय दिकपरिवर्तक" },
        questionType: "MCQ",
        promptI18n: {
          en: "Why is a split-ring commutator needed in a DC electric motor?",
          hi: "दिष्ट धारा विद्युत मोटर में विभक्त वलय दिकपरिवर्तक क्यों आवश्यक है?",
        },
        optionsI18n: [
          { en: "To reverse coil current every half rotation for unidirectional torque", hi: "प्रत्येक आधे चक्कर में धारा उलटकर एक ही दिशा में घूर्णन बनाए रखने के लिए" },
          { en: "To stop the rotor completely after 90 degrees", hi: "90 डिग्री के बाद रोटर रोकने के लिए" },
          { en: "To double battery voltage", hi: "बैटरी विभवांतर दोगुना करने के लिए" },
          { en: "To eliminate magnetic poles", hi: "चुंबकीय ध्रुव हटाने के लिए" },
        ],
        correctIndex: 0,
        explanationI18n: {
          en: "Without reversing current every 180°, electromagnetic force would flip and oscillate the coil.",
          hi: "धारा की दिशा बदले बिना कुंडली एक ही दिशा में लगातार नहीं घूम पाएगी।",
        },
        difficulty: "INTERMEDIATE",
      },
    ],
  },
  {
    slug: "gear-train-quiz",
    lessonSlug: "gear-train-assembly",
    experienceSlug: "gear-train-assembly",
    subjectSlug: "engineering",
    contextType: "COLLEGE",
    assessmentType: "LESSON_QUIZ",
    titleI18n: { en: "Spur Gear Ratio & Torque Check", hi: "गियर अनुपात और टॉर्क जांच" },
    descriptionI18n: {
      en: "Confirm speed reduction and mechanical torque gain across meshed spur gears.",
      hi: "गियर ट्रेन में गति कमी और टॉर्क वृद्धि का सत्यापन करें।",
    },
    passingPercent: 60,
    estimatedMinutes: 4,
    questions: [
      {
        questionKey: "q1-gear-torque",
        conceptKey: "gear_speed_torque_ratio",
        conceptLabelI18n: { en: "Gear Ratio & Torque", hi: "गियर अनुपात और टॉर्क" },
        questionType: "MCQ",
        promptI18n: {
          en: "A 12-tooth pinion drives a 24-tooth spur gear. Compared to the pinion, the driven gear:",
          hi: "12 दांतों वाला पिनियन 24 दांतों वाले गियर को चलाता है। चालित गियर:",
        },
        optionsI18n: [
          { en: "Turns opposite at half RPM with ~2× torque", hi: "विपरीत दिशा में आधी गति और दोगुने टॉर्क से घूमता है" },
          { en: "Turns same direction at double RPM", hi: "उसी दिशा में दोगुनी गति से घूमता है" },
          { en: "Produces zero torque", hi: "शून्य टॉर्क उत्पन्न करता है" },
          { en: "Stops permanently", hi: "रुक जाता है" },
        ],
        correctIndex: 0,
        explanationI18n: {
          en: "Gear ratio = 24 / 12 = 2:1, halving angular speed while ideally doubling torque in reverse sense.",
          hi: "24/12 = 2:1 अनुपात के कारण गति आधी और टॉर्क दोगुना हो जाता है।",
        },
        difficulty: "INTERMEDIATE",
      },
    ],
  },
];
