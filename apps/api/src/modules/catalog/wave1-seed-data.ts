import type {
  DifficultyLevel,
  I18nText,
  LearningContextType,
  LearningModality,
  SubscriptionTier,
} from "@simex/types";
import { WAVE_1_CURRICULA } from "@simex/types";

export interface SeedCurriculumDef {
  code: string;
  nameI18n: I18nText;
  contextType: LearningContextType;
  authority: string;
}

export interface SeedSubjectDef {
  slug: string;
  titleI18n: I18nText;
  descriptionI18n: I18nText;
  iconKey: string;
  colorHex: string;
  supportedContexts: LearningContextType[];
  sortOrder: number;
}

export interface SeedLessonDef {
  slug: string;
  titleI18n: I18nText;
  summaryI18n: I18nText;
  primaryModality: LearningModality;
  estimatedMinutes: number;
  supports3d: boolean;
  supportsAr: boolean;
  supportsSimulation: boolean;
  experienceSlug?: string;
  simulationSlug?: string;
  requiredTier?: SubscriptionTier;
  sortOrder: number;
}

export interface SeedChapterDef {
  slug: string;
  titleI18n: I18nText;
  sortOrder: number;
  estimatedMinutes: number;
  lessons: SeedLessonDef[];
}

export interface SeedCourseDef {
  slug: string;
  subjectSlug: string;
  curriculumCode: string;
  contextType: LearningContextType;
  difficulty: DifficultyLevel;
  requiredTier: SubscriptionTier;
  titleI18n: I18nText;
  summaryI18n: I18nText;
  thumbnailKey: string;
  chapters: SeedChapterDef[];
}

export const WAVE_1_CURRICULA_SEED: SeedCurriculumDef[] = [
  {
    code: WAVE_1_CURRICULA.SCHOOL_CLASS_8,
    nameI18n: { en: "CBSE Class 8 (NCERT)", hi: "सीबीएसई कक्षा 8 (एनसीईआरटी)" },
    contextType: "SCHOOL",
    authority: "CBSE / NCERT",
  },
  {
    code: WAVE_1_CURRICULA.SCHOOL_CLASS_9,
    nameI18n: { en: "CBSE Class 9 (NCERT)", hi: "सीबीएसई कक्षा 9 (एनसीईआरटी)" },
    contextType: "SCHOOL",
    authority: "CBSE / NCERT",
  },
  {
    code: WAVE_1_CURRICULA.SCHOOL_CLASS_10,
    nameI18n: { en: "CBSE Class 10 (NCERT)", hi: "सीबीएसई कक्षा 10 (एनसीईआरटी)" },
    contextType: "SCHOOL",
    authority: "CBSE / NCERT",
  },
  {
    code: WAVE_1_CURRICULA.COLLEGE_ENG_YEAR_1,
    nameI18n: { en: "First-Year B.Tech Engineering Physics & Basics", hi: "प्रथम वर्ष इंजीनियरिंग भौतिकी" },
    contextType: "COLLEGE",
    authority: "Engineering Foundation",
  },
];

export const WAVE_1_SUBJECTS_SEED: SeedSubjectDef[] = [
  {
    slug: "biology",
    titleI18n: { en: "Biology", hi: "जीव विज्ञान" },
    descriptionI18n: {
      en: "Living cells, human anatomy, and physiological processes in 3D and markerless AR.",
      hi: "कोशिकाएं, मानव शरीर रचना और जैव प्रक्रम का 3D व एआर में अध्ययन।",
    },
    iconKey: "HeartBiology",
    colorHex: "#E11D48",
    supportedContexts: ["SCHOOL"],
    sortOrder: 1,
  },
  {
    slug: "physics",
    titleI18n: { en: "Physics", hi: "भौतिक विज्ञान" },
    descriptionI18n: {
      en: "Electricity, optics, electromagnetism, and gravitation with deterministic labs.",
      hi: "विद्युत, प्रकाशिकी, चुंबकत्व और गुरुत्वाकर्षण के सटीक वर्चुअल प्रयोग।",
    },
    iconKey: "PhysicsAtom",
    colorHex: "#4169E1",
    supportedContexts: ["SCHOOL", "COLLEGE"],
    sortOrder: 2,
  },
  {
    slug: "chemistry",
    titleI18n: { en: "Chemistry", hi: "रसायन विज्ञान" },
    descriptionI18n: {
      en: "Atomic orbitals, 3D molecular geometry, and acid-base titration simulations.",
      hi: "परमाणु संरचना, अणु ज्यामिति और अम्ल-क्षार अनुमापन प्रयोग।",
    },
    iconKey: "ChemistryFlask",
    colorHex: "#8B5CF6",
    supportedContexts: ["SCHOOL"],
    sortOrder: 3,
  },
  {
    slug: "mathematics",
    titleI18n: { en: "Mathematics", hi: "गणित" },
    descriptionI18n: {
      en: "Interactive 3D mensuration solids, coordinate geometry planes, and trigonometry.",
      hi: "त्रिविमीय क्षेत्रमिति, निर्देशांक ज्यामिति और त्रिकोणमिति का दृश्य अन्वेषण।",
    },
    iconKey: "MathCompass",
    colorHex: "#0EA5E9",
    supportedContexts: ["SCHOOL", "COLLEGE"],
    sortOrder: 4,
  },
  {
    slug: "engineering",
    titleI18n: { en: "Basic Engineering", hi: "मूलभूत अभियांत्रिकी" },
    descriptionI18n: {
      en: "Gear trains, digital logic gates, measurement instruments, and circuit fundamentals.",
      hi: "गियर ट्रेन, लॉजिक गेट्स, मापन यंत्र और परिपथ सिद्धांत।",
    },
    iconKey: "EngGears",
    colorHex: "#16A36A",
    supportedContexts: ["COLLEGE"],
    sortOrder: 5,
  },
];

export const WAVE_1_COURSES_SEED: SeedCourseDef[] = [
  {
    slug: "class-10-life-processes-anatomy",
    subjectSlug: "biology",
    curriculumCode: WAVE_1_CURRICULA.SCHOOL_CLASS_10,
    contextType: "SCHOOL",
    difficulty: "BEGINNER",
    requiredTier: "FREE",
    titleI18n: { en: "Life Processes & Human Anatomy 3D", hi: "जैव प्रक्रम और मानव शरीर रचना" },
    summaryI18n: {
      en: "Explore the human heart cardiac cycle and respiratory alveoli on your desk in 3D/AR.",
      hi: "मानव हृदय और श्वसन तंत्र को 3D व एआर मॉडल के माध्यम से समझें।",
    },
    thumbnailKey: "heart3d",
    chapters: [
      {
        slug: "double-circulation",
        titleI18n: { en: "Ch 6 · Transportation in Humans", hi: "अध्याय 6 · मानव में परिवहन" },
        sortOrder: 1,
        estimatedMinutes: 25,
        lessons: [
          {
            slug: "human-heart-chambers",
            titleI18n: { en: "Human Heart & Double Circulation", hi: "मानव हृदय और दोहरा परिसंचरण" },
            summaryI18n: {
              en: "Inspect atria, ventricles, bicuspid/tricuspid valves, and systemic circulation in 3D and AR.",
              hi: "हृदय के चारों कक्षों, कपाटों और दोहरे परिसंचरण का 3D व एआर निरीक्षण।",
            },
            primaryModality: "MARKERLESS_AR",
            estimatedMinutes: 12,
            supports3d: true,
            supportsAr: true,
            supportsSimulation: false,
            experienceSlug: "human-heart-cutaway",
            sortOrder: 1,
          },
          {
            slug: "human-respiratory-alveoli",
            titleI18n: { en: "Respiratory System & Alveoli Exchange", hi: "श्वसन तंत्र और कूपिकाओं में गैस विनिमय" },
            summaryI18n: {
              en: "Trace diaphragm mechanics, bronchial tree airflow, and alveolar oxygen diffusion.",
              hi: "डायाफ्राम की गति और कूपिकाओं में ऑक्सीजन विनिमय को समझें।",
            },
            primaryModality: "THREE_D",
            estimatedMinutes: 13,
            supports3d: true,
            supportsAr: true,
            supportsSimulation: false,
            experienceSlug: "human-respiratory-system",
            sortOrder: 2,
          },
        ],
      },
    ],
  },
  {
    slug: "class-8-9-cell-structure-3d",
    subjectSlug: "biology",
    curriculumCode: WAVE_1_CURRICULA.SCHOOL_CLASS_9,
    contextType: "SCHOOL",
    difficulty: "BEGINNER",
    requiredTier: "FREE",
    titleI18n: { en: "Cell Architecture & Heredity Foundations", hi: "कोशिका संरचना और आनुवंशिकता" },
    summaryI18n: {
      en: "Compare plant and animal cells in cutaway 3D and unwind DNA base pairs.",
      hi: "पादप व जंतु कोशिका के अंगकों और डीएनए संरचना का अध्ययन करें।",
    },
    thumbnailKey: "cell3d",
    chapters: [
      {
        slug: "eukaryotic-organelles",
        titleI18n: { en: "Fundamental Unit of Life", hi: "जीवन की मौलिक इकाई" },
        sortOrder: 1,
        estimatedMinutes: 20,
        lessons: [
          {
            slug: "animal-vs-plant-cell",
            titleI18n: { en: "Animal vs Plant Cell Organelles", hi: "जंतु और पादप कोशिका तुलना" },
            summaryI18n: {
              en: "Toggle cell wall, chloroplasts, mitochondria, and nucleus layers interactively.",
              hi: "कोशिका भित्ति, हरितलवक और माइटोकॉन्ड्रिया परतों को अलग-अलग देखें।",
            },
            primaryModality: "THREE_D",
            estimatedMinutes: 10,
            supports3d: true,
            supportsAr: true,
            supportsSimulation: false,
            experienceSlug: "eukaryotic-cell-compare",
            sortOrder: 1,
          },
          {
            slug: "dna-double-helix",
            titleI18n: { en: "DNA Double Helix Intro", hi: "डीएनए द्वि-कुंडलिनी परिचय" },
            summaryI18n: {
              en: "Inspect base pairing (A-T, G-C) on the sugar-phosphate backbone.",
              hi: "शर्करा-फॉस्फेट आधार पर क्षार युग्मन का 3D दृश्य देखें।",
            },
            primaryModality: "THREE_D",
            estimatedMinutes: 10,
            supports3d: true,
            supportsAr: true,
            supportsSimulation: false,
            experienceSlug: "dna-double-helix",
            sortOrder: 2,
          },
        ],
      },
    ],
  },
  {
    slug: "class-10-electricity-ray-optics",
    subjectSlug: "physics",
    curriculumCode: WAVE_1_CURRICULA.SCHOOL_CLASS_10,
    contextType: "SCHOOL",
    difficulty: "INTERMEDIATE",
    requiredTier: "FREE",
    titleI18n: { en: "Electricity, Motors & Ray Optics Lab", hi: "विद्युत, मोटर और किरण प्रकाशिकी" },
    summaryI18n: {
      en: "Verify Ohm's Law in the deterministic circuit lab, trace convex lenses, and inspect DC motor coils.",
      hi: "ओम के नियम का वर्चुअल प्रयोग करें, उत्तल लेंस और विद्युत मोटर को समझें।",
    },
    thumbnailKey: "ohmsLab",
    chapters: [
      {
        slug: "electricity-circuits",
        titleI18n: { en: "Ch 11 · Electricity & Circuits", hi: "अध्याय 11 · विद्युत और परिपथ" },
        sortOrder: 1,
        estimatedMinutes: 24,
        lessons: [
          {
            slug: "ohms-law-dc-lab",
            titleI18n: { en: "Ohm's Law & Power Virtual Lab", hi: "ओम का नियम वर्चुअल प्रयोगशाला" },
            summaryI18n: {
              en: "Vary supply voltage and load resistance to plot verified linear V-I curves.",
              hi: "वोल्टेज व प्रतिरोध बदलकर वास्तविक धारा और शक्ति की गणना देखें।",
            },
            primaryModality: "SIMULATION",
            estimatedMinutes: 14,
            supports3d: false,
            supportsAr: false,
            supportsSimulation: true,
            simulationSlug: "dc-ohms-law-lab",
            sortOrder: 1,
          },
          {
            slug: "dc-motor-magnetic-field",
            titleI18n: { en: "Magnetic Effects & Electric Motor", hi: "चुंबकीय प्रभाव और विद्युत मोटर" },
            summaryI18n: {
              en: "Visualize Fleming's Left-Hand Rule and split-ring commutator rotation in 3D.",
              hi: "फ्लेमिंग के वामहस्त नियम और आर्मेचर घूर्णन को 3D में देखें।",
            },
            primaryModality: "THREE_D",
            estimatedMinutes: 10,
            supports3d: true,
            supportsAr: true,
            supportsSimulation: false,
            experienceSlug: "electric-motor-cutaway",
            sortOrder: 2,
          },
        ],
      },
      {
        slug: "ray-optics-lenses",
        titleI18n: { en: "Ch 9 · Light Reflection & Refraction", hi: "अध्याय 9 · प्रकाश परावर्तन व अपवर्तन" },
        sortOrder: 2,
        estimatedMinutes: 16,
        lessons: [
          {
            slug: "thin-lens-ray-tracer",
            titleI18n: { en: "Convex & Concave Lens Ray Lab", hi: "उत्तल और अवतल लेंस प्रयोग" },
            summaryI18n: {
              en: "Move object distance relative to F and 2F to compute real/virtual image magnification.",
              hi: "वस्तु की दूरी बदलकर प्रतिबिंब की स्थिति और आवर्धन जांचें।",
            },
            primaryModality: "SIMULATION",
            estimatedMinutes: 16,
            supports3d: true,
            supportsAr: false,
            supportsSimulation: true,
            experienceSlug: "ray-optics-bench",
            simulationSlug: "ray-optics-thin-lens",
            sortOrder: 1,
          },
        ],
      },
    ],
  },
  {
    slug: "class-9-10-chemistry-atoms-titration",
    subjectSlug: "chemistry",
    curriculumCode: WAVE_1_CURRICULA.SCHOOL_CLASS_10,
    contextType: "SCHOOL",
    difficulty: "BEGINNER",
    requiredTier: "FREE",
    titleI18n: { en: "Atomic Shells, Molecules & Acids-Bases Lab", hi: "परमाणु संरचना, अणु और अम्ल-क्षार प्रयोग" },
    summaryI18n: {
      en: "Inspect Bohr electron shells, VSEPR molecules, and phenolphthalein titration color curves.",
      hi: "इलेक्ट्रॉन कोश, अणु बंधन और अनुमापन वक्र का वर्चुअल अभ्यास करें।",
    },
    thumbnailKey: "atom3d",
    chapters: [
      {
        slug: "atoms-molecules",
        titleI18n: { en: "Atoms, Bonding & pH Reactions", hi: "परमाणु, आबंधन और अभिक्रियाएं" },
        sortOrder: 1,
        estimatedMinutes: 22,
        lessons: [
          {
            slug: "bohr-atomic-orbitals",
            titleI18n: { en: "Atomic Structure & Electron Shells", hi: "परमाणु संरचना और इलेक्ट्रॉन कोश" },
            summaryI18n: {
              en: "Inspect K, L, M shells, valence electrons, and Carbon tetrahedral geometry.",
              hi: "इलेक्ट्रॉन विन्यास और कार्बन की चतुष्फलकीय ज्यामिति देखें।",
            },
            primaryModality: "THREE_D",
            estimatedMinutes: 10,
            supports3d: true,
            supportsAr: true,
            supportsSimulation: false,
            experienceSlug: "atomic-bohr-shells",
            sortOrder: 1,
          },
          {
            slug: "acid-base-titration-lab",
            titleI18n: { en: "Acids, Bases & pH Titration Lab", hi: "अम्ल, क्षार और अनुमापन प्रयोगशाला" },
            summaryI18n: {
              en: "Add measured base drops deterministically and inspect the equivalence point pH curve.",
              hi: "बूंद-बूंद क्षार मिलाकर उदासीनीकरण बिंदु और pH परिवर्तन मापें।",
            },
            primaryModality: "SIMULATION",
            estimatedMinutes: 12,
            supports3d: false,
            supportsAr: false,
            supportsSimulation: true,
            simulationSlug: "acid-base-titration",
            sortOrder: 2,
          },
        ],
      },
    ],
  },
  {
    slug: "class-8-10-mensuration-geometry-3d",
    subjectSlug: "mathematics",
    curriculumCode: WAVE_1_CURRICULA.SCHOOL_CLASS_10,
    contextType: "SCHOOL",
    difficulty: "BEGINNER",
    requiredTier: "FREE",
    titleI18n: { en: "3D Mensuration Solids & Coordinate Planes", hi: "ठोस क्षेत्रमिति और निर्देशांक ज्यामिति" },
    summaryI18n: {
      en: "Unfold cones, cylinders, spheres, and frustums into 2D nets to master surface area & volume.",
      hi: "शंकु, बेलन और गोले के पृष्ठीय क्षेत्रफल व आयतन को 3D विस्तार से समझें।",
    },
    thumbnailKey: "solids3d",
    chapters: [
      {
        slug: "surface-area-volume",
        titleI18n: { en: "Surface Areas & Volumes in 3D", hi: "पृष्ठीय क्षेत्रफल और आयतन" },
        sortOrder: 1,
        estimatedMinutes: 15,
        lessons: [
          {
            slug: "cone-cylinder-frustum-3d",
            titleI18n: { en: "Cone, Cylinder & Frustum Net Unfolding", hi: "शंकु, बेलन और छिन्नक विस्तार" },
            summaryI18n: {
              en: "Adjust radius and slant height while observing curved surface nets unfold live.",
              hi: "त्रिज्या और तिर्यक ऊंचाई बदलकर वक्र पृष्ठ का क्षेत्रफल समझें।",
            },
            primaryModality: "THREE_D",
            estimatedMinutes: 15,
            supports3d: true,
            supportsAr: true,
            supportsSimulation: true,
            experienceSlug: "mensuration-solids-3d",
            simulationSlug: "mensuration-volume-calc",
            sortOrder: 1,
          },
        ],
      },
    ],
  },
  {
    slug: "eng-year1-physics-circuits-mechanics",
    subjectSlug: "engineering",
    curriculumCode: WAVE_1_CURRICULA.COLLEGE_ENG_YEAR_1,
    contextType: "COLLEGE",
    difficulty: "INTERMEDIATE",
    requiredTier: "FREE",
    titleI18n: { en: "First-Year Engineering Physics & Mechanics", hi: "प्रथम वर्ष इंजीनियरिंग भौतिकी और यांत्रिकी" },
    summaryI18n: {
      en: "Master DC/RLC circuit analysis, gear train torque ratios, Vernier precision, and wave optics.",
      hi: "विद्युत परिपथ, गियर टॉर्क अनुपात, वर्नियर मापन और तरंग प्रकाशिकी का अभ्यास करें।",
    },
    thumbnailKey: "gears3d",
    chapters: [
      {
        slug: "eng-circuits-logic",
        titleI18n: { en: "Module 1 · Electrical & Digital Foundations", hi: "मॉड्यूल 1 · विद्युत व डिजिटल आधार" },
        sortOrder: 1,
        estimatedMinutes: 26,
        lessons: [
          {
            slug: "eng-dc-power-transfer-lab",
            titleI18n: { en: "Circuit Analysis & Power Dissipation Lab", hi: "परिपथ विश्लेषण और शक्ति क्षय प्रयोग" },
            summaryI18n: {
              en: "Reusable Ohm's Law & maximum power transfer simulation calibrated for engineering tolerances.",
              hi: "इंजीनियरिंग सटीकता के साथ ओम नियम और अधिकतम शक्ति अंतरण प्रयोग।",
            },
            primaryModality: "SIMULATION",
            estimatedMinutes: 14,
            supports3d: false,
            supportsAr: false,
            supportsSimulation: true,
            simulationSlug: "dc-ohms-law-lab",
            sortOrder: 1,
          },
          {
            slug: "digital-logic-gates-lab",
            titleI18n: { en: "Combinational Logic Gates Simulator", hi: "लॉजिक गेट्स व बाइनरी सिम्युलेटर" },
            summaryI18n: {
              en: "Toggle binary inputs across AND, OR, XOR, and NAND truth tables deterministically.",
              hi: "तर्क द्वारों की सत्यता सारणी और बाइनरी आउटपुट का सटीक परीक्षण।",
            },
            primaryModality: "SIMULATION",
            estimatedMinutes: 12,
            supports3d: false,
            supportsAr: false,
            supportsSimulation: true,
            simulationSlug: "digital-logic-gates",
            sortOrder: 2,
          },
        ],
      },
      {
        slug: "eng-gears-vernier",
        titleI18n: { en: "Module 2 · Gears & Precision Metrology", hi: "मॉड्यूल 2 · गियर व सूक्ष्म मापन" },
        sortOrder: 2,
        estimatedMinutes: 24,
        lessons: [
          {
            slug: "gear-trains-torque-3d",
            titleI18n: { en: "Spur Gear Trains & Mechanical Advantage", hi: "गियर ट्रेन और यांत्रिक लाभ" },
            summaryI18n: {
              en: "Inspect involute gear meshing in 3D/AR and compute output RPM and torque ratio.",
              hi: "गियर दांतों के मिलान को 3D/AR में देखें और टॉर्क अनुपात निकालें।",
            },
            primaryModality: "THREE_D",
            estimatedMinutes: 12,
            supports3d: true,
            supportsAr: true,
            supportsSimulation: true,
            experienceSlug: "gear-train-assembly",
            simulationSlug: "gear-torque-ratio",
            sortOrder: 1,
          },
          {
            slug: "vernier-calliper-virtual-lab",
            titleI18n: { en: "Vernier Calliper & Zero Error Lab", hi: "वर्नियर कैलिपर्स मापन प्रयोग" },
            summaryI18n: {
              en: "Measure cylinder diameter using main scale, vernier coincidence, and least count rules.",
              hi: "मुख्य पैमाने, वर्नियर पाठ्यांक और शून्यांक त्रुटि के साथ व्यास मापें।",
            },
            primaryModality: "SIMULATION",
            estimatedMinutes: 12,
            supports3d: true,
            supportsAr: false,
            supportsSimulation: true,
            experienceSlug: "vernier-calliper-3d",
            simulationSlug: "vernier-calliper-lab",
            sortOrder: 2,
          },
        ],
      },
    ],
  },
];
