/**
 * Zero-cost deterministic local embedding generator for PostgreSQL pgvector(1536).
 * Uses bilingual concept bridges + unigram/trigram signed feature hashing + L2 normalization
 * so cosine similarity (`1 - (embedding <=> query)`) works offline without paid API keys.
 */
const BILINGUAL_BRIDGES: Record<string, string[]> = {
  heart: ["हृदय", "cardiac", "circulation", "blood", "रक्त", "परिसंचरण"],
  हृदय: ["heart", "cardiac", "circulation"],
  ventricle: ["निलय", "chamber", "pump", "systole", "पंप", "कक्ष"],
  निलय: ["ventricle", "chamber", "left", "right"],
  left: ["बायाँ", "oxygenated", "aorta"],
  बायाँ: ["left", "ventricle", "oxygenated"],
  right: ["दायाँ", "deoxygenated", "pulmonary"],
  दायाँ: ["right", "ventricle", "deoxygenated"],
  aorta: ["महाधमनी", "artery", "oxygenated", "systemic"],
  महाधमनी: ["aorta", "artery", "blood"],
  valve: ["कपाट", "bicuspid", "mitral", "backflow"],
  कपाट: ["valve", "bicuspid", "mitral"],
  cell: ["कोशिका", "organelle", "membrane", "cytoplasm"],
  कोशिका: ["cell", "organelle", "membrane"],
  nucleus: ["केंद्रक", "dna", "control"],
  केंद्रक: ["nucleus", "dna", "cell"],
  mitochondria: ["माइटोकॉन्ड्रिया", "atp", "energy", "ऊर्जा"],
  माइटोकॉन्ड्रिया: ["mitochondria", "atp", "energy"],
  chloroplast: ["हरितलवक", "photosynthesis", "plant", "पादप"],
  हरितलवक: ["chloroplast", "photosynthesis", "plant"],
  motor: ["मोटर", "armature", "commutator", "torque", "fleming"],
  मोटर: ["motor", "armature", "torque"],
  commutator: ["दिकपरिवर्तक", "split", "ring", "current"],
  दिकपरिवर्तक: ["commutator", "split", "ring"],
  ohm: ["ओम", "voltage", "current", "resistance", "circuit", "परिपथ", "प्रतिरोध"],
  ओम: ["ohm", "voltage", "current", "resistance"],
  gear: ["गियर", "pinion", "torque", "ratio", "teeth"],
  गियर: ["gear", "pinion", "torque", "ratio"],
  cone: ["शंकु", "volume", "cylinder", "mensuration", "आयतन"],
  शंकु: ["cone", "volume", "cylinder"],
  cylinder: ["बेलन", "surface", "volume", "radius"],
  बेलन: ["cylinder", "volume", "surface"],
};

function fnv1aHash(token: string, seed = 2166136261): number {
  let h = seed >>> 0;
  for (let i = 0; i < token.length; i += 1) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function computeLocalEmbedding(text: string, dimensions = 1536): number[] {
  const vec = new Array<number>(dimensions).fill(0);
  // Preserve Unicode combining marks (\p{M}) so Devanagari matras, anusvara, and chandrabindu stay intact.
  const cleaned = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ");
  const rawTokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);
  const weightedTerms: Array<{ term: string; weight: number }> = [];

  for (const tok of rawTokens) {
    weightedTerms.push({ term: `w:${tok}`, weight: 1.6 });
    const bridged = BILINGUAL_BRIDGES[tok];
    if (bridged) {
      for (const syn of bridged) {
        weightedTerms.push({ term: `w:${syn}`, weight: 1.1 });
      }
    }
    if (tok.length >= 4) {
      for (let i = 0; i <= tok.length - 3; i += 1) {
        weightedTerms.push({ term: `g:${tok.slice(i, i + 3)}`, weight: 0.35 });
      }
    }
  }

  if (weightedTerms.length === 0) {
    vec[0] = 1;
    return vec;
  }

  for (const { term, weight } of weightedTerms) {
    const idx = fnv1aHash(term) % dimensions;
    const sign = (fnv1aHash(term, 1469598103) & 1) === 0 ? 1 : -1;
    vec[idx] = (vec[idx] ?? 0) + sign * weight;
  }

  let normSq = 0;
  for (let i = 0; i < dimensions; i += 1) {
    normSq += (vec[i] ?? 0) * (vec[i] ?? 0);
  }
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < dimensions; i += 1) {
    vec[i] = Number(((vec[i] ?? 0) / norm).toFixed(6));
  }
  return vec;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    dot += av * bv;
    normA += av * av;
    normB += bv * bv;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export function toPgVectorLiteral(vec: number[]): string {
  return `[${vec.join(",")}]`;
}
