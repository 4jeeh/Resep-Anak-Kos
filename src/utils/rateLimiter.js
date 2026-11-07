/**
 * @fileoverview Rate Limiter & Offline Regional Grounding Engine
 * Provides IP-based in-memory rate limiting (5 req/min/IP) and a zero-cost,
 * zero-downtime Regional Recipe & Price Index fallback engine.
 */

import regionalData from '../data/regionalData.json' with { type: 'json' };
import defaultRecipes from '../data/defaultRecipes.json' with { type: 'json' };

const ipBuckets = new Map();

/**
 * Checks and updates the rate limit bucket for a given IP address.
 * @param {string} ip - Client IP address from x-forwarded-for
 * @param {number} [maxRequests=5] - Max requests allowed per window
 * @param {number} [windowMs=60000] - Window duration in ms (default 1 minute)
 * @returns {{ allowed: boolean, remaining: number, resetInSeconds: number }}
 */
export function checkRateLimit(ip = 'anonymous', maxRequests = 5, windowMs = 60000) {
  const now = Date.now();
  const cleanIp = String(ip).split(',')[0].trim().slice(0, 64) || 'anonymous';

  if (ipBuckets.size >= 2000) {
    for (const [key, bucket] of ipBuckets.entries()) {
      if (now - bucket.windowStart > windowMs) {
        ipBuckets.delete(key);
      }
    }
    while (ipBuckets.size >= 2000) {
      const oldestKey = ipBuckets.keys().next().value;
      if (oldestKey === undefined) break;
      ipBuckets.delete(oldestKey);
    }
  }

  const record = ipBuckets.get(cleanIp);
  if (!record || now - record.windowStart >= windowMs) {
    ipBuckets.set(cleanIp, { count: 1, windowStart: now });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetInSeconds: Math.ceil(windowMs / 1000)
    };
  }

  if (record.count >= maxRequests) {
    const resetInSeconds = Math.max(1, Math.ceil((windowMs - (now - record.windowStart)) / 1000));
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds
    };
  }

  record.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - record.count),
    resetInSeconds: Math.ceil((windowMs - (now - record.windowStart)) / 1000)
  };
}

/**
 * Finds region metadata by ID, falling back to jogja_solo.
 * @param {string} regionId
 */
export function getRegionById(regionId) {
  return (
    regionalData.regions.find((r) => r.id === regionId) ||
    regionalData.regions[0]
  );
}

/**
 * Formats a numeric price according to the region's currency.
 * @param {number} amount
 * @param {Object} region
 */
export function formatRegionalCurrency(amount, region) {
  const num = Number(amount) || 0;
  if (region?.currency === 'IDR') {
    return `Rp ${num.toLocaleString('id-ID')}`;
  }
  return `${region?.currencySymbol || '$'}${num.toLocaleString('en-US')}`;
}

/**
 * Extracts a numeric budget from a natural-language user message if present.
 * @param {string} text
 * @param {Object} region
 * @returns {number|null}
 */
export function extractBudgetFromText(text, region) {
  if (!text) return null;
  const clean = text.toLowerCase();

  const rbMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*(rb|ribu|k)\b/);
  if (rbMatch) {
    const val = parseFloat(rbMatch[1].replace(',', '.'));
    return Math.round(val * 1000);
  }

  const idrMatch = clean.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{4,6})\b/);
  if (idrMatch) {
    const raw = idrMatch[1].replace(/[.,]/g, '');
    const num = parseInt(raw, 10);
    if (num >= 3000 && num <= 500000) return num;
  }

  const globalMatch = clean.match(/(?:[$£€]\s*)(\d+(?:\.\d+)?)\b/);
  if (globalMatch) {
    return parseFloat(globalMatch[1]);
  }

  if (region?.country === 'GLOBAL') {
    const plainNum = clean.match(/\b(\d{1,2})\s*(?:dollars?|bucks?|pounds?|quid|usd|gbp)?\b/);
    if (plainNum) {
      const val = parseInt(plainNum[1], 10);
      if (val >= 1 && val <= 50) return val;
    }
  }

  return null;
}

/**
 * Generates a realistic Dual-Solution Output (Option A: Street Food & Option B: Cook in Dorm)
 * grounded in the selected region's real cost of living.
 * @param {{ budget: number, regionId: string, lang: string }} params
 */
export function generateGroundedDualSolution({ budget, regionId = 'jogja_solo', lang = 'id' }) {
  const region = getRegionById(regionId);
  const isEn = lang === 'en';
  const rawNum = Number(budget);
  const parsedBudget =
    Number.isFinite(rawNum) && rawNum > 0
      ? Math.min(10000000, Math.round(rawNum))
      : region.defaultBudget;

  const streetList = region.streetFoodOptions || [];
  const matchedStreet =
    streetList.find((o) => parsedBudget >= o.minPrice && parsedBudget <= o.maxPrice) ||
    (parsedBudget < streetList[0]?.minPrice ? streetList[0] : streetList[streetList.length - 1]);

  const cookList = region.cookOptions || [];
  const matchedCook =
    cookList.find((o) => parsedBudget >= o.minPrice && parsedBudget <= o.maxPrice) ||
    (parsedBudget < cookList[0]?.minPrice ? cookList[0] : cookList[cookList.length - 1]);

  const regionRecipes = defaultRecipes.filter((r) => r.region === region.id);
  const pool = regionRecipes.length > 0 ? regionRecipes : defaultRecipes;
  const affordableRecipes = pool.filter((r) =>
    region.currency === 'IDR' ? r.costIdr <= parsedBudget : r.costUsd <= parsedBudget
  );
  const chosenRecipe =
    affordableRecipes.length > 0
      ? affordableRecipes[Math.abs(parsedBudget) % affordableRecipes.length]
      : pool[0];

  const formattedBudget = formatRegionalCurrency(parsedBudget, region);

  return {
    regionId: region.id,
    regionName: isEn ? region.nameEn : region.name,
    shortName: region.shortName,
    budgetFormatted: formattedBudget,
    optionA: {
      label: isEn ? 'Option A: Buy Ready-to-Eat Nearby' : 'Opsi A: Beli Jadi di Sekitar Kos',
      title: isEn ? matchedStreet.titleEn : matchedStreet.title,
      place: matchedStreet.place,
      breakdown: isEn ? matchedStreet.breakdownEn : matchedStreet.breakdown
    },
    optionB: {
      label: isEn ? 'Option B: Cook in Your Dorm' : 'Opsi B: Masak Sendiri di Kamar Kos',
      title: isEn ? matchedCook.titleEn : matchedCook.title,
      breakdown: isEn ? matchedCook.ingredientsBreakdownEn : matchedCook.ingredientsBreakdown,
      steps: isEn ? matchedCook.stepsSummaryEn : matchedCook.stepsSummary
    },
    bonusRecipe: {
      id: chosenRecipe.id,
      title: isEn ? chosenRecipe.titleEn : chosenRecipe.title,
      cookTimeMinutes: chosenRecipe.cookTimeMinutes,
      equipment: chosenRecipe.equipment
    }
  };
}

/**
 * Generates a realistic, empathetic, regionally grounded conversational response
 * when the serverless AI is offline or rate-limited.
 * @param {{ prompt: string, regionId: string, lang: string }} params
 */
export function generateOfflineChatReply({ prompt = '', regionId = 'jogja_solo', lang = 'id' }) {
  const region = getRegionById(regionId);
  const isEn = lang === 'en';
  const cleanPrompt = String(prompt).toLowerCase().trim();

  if (!moderateContentOffline(cleanPrompt, '', '')) {
    return isEn
      ? 'Hold up! Dorm Chef only serves safe, legal, student-friendly food recipes. Tell me what ingredients or budget you have in your dorm!'
      : 'Waduh, tahan dulu! Dukun Dapur cuma melayani resep masakan halal, aman, dan ramah kantong anak kos. Coba sebutin bahan atau sisa budget di dompetmu!';
  }

  const detectedBudget = extractBudgetFromText(cleanPrompt, region);
  if (detectedBudget !== null) {
    const dual = generateGroundedDualSolution({
      budget: detectedBudget,
      regionId: region.id,
      lang
    });

    if (isEn) {
      return [
        `With ${dual.budgetFormatted} in ${dual.shortName}, you don't have to eat sad plain rice! Here are two realistic ways to eat well today:`,
        ``,
        `[Option A] ${dual.optionA.label} (${dual.optionA.place}):`,
        `${dual.optionA.title} (${dual.optionA.breakdown}).`,
        ``,
        `[Option B] ${dual.optionB.label}:`,
        `${dual.optionB.title} (${dual.optionB.breakdown}).`,
        `How to cook: ${dual.optionB.steps}`
      ].join('\n');
    }

    return [
      `Tenang, pegang uang ${dual.budgetFormatted} di daerah ${dual.shortName} itu masih sangat aman buat makan layak dan kenyang! Ini 2 opsi paling realistis buat kamu:`,
      ``,
      `[Opsi A] ${dual.optionA.label} (${dual.optionA.place}):`,
      `${dual.optionA.title} (${dual.optionA.breakdown}).`,
      ``,
      `[Opsi B] ${dual.optionB.label}:`,
      `${dual.optionB.title} (${dual.optionB.breakdown}).`,
      `Cara masak singkat: ${dual.optionB.steps}`
    ].join('\n');
  }

  const words = cleanPrompt
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const scored = defaultRecipes
    .map((recipe) => {
      let score = recipe.region === region.id ? 2 : 0;
      const haystack = [
        recipe.title,
        recipe.titleEn,
        ...(recipe.keywords || []),
        ...(recipe.ingredients || []),
        ...(recipe.ingredientsEn || [])
      ]
        .join(' ')
        .toLowerCase();

      for (const w of words) {
        if (haystack.includes(w)) score += 5;
      }
      return { recipe, score };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored[0]?.score > 2 ? scored[0].recipe : defaultRecipes.find((r) => r.region === region.id) || defaultRecipes[0];
  const second = scored[1]?.recipe || defaultRecipes[1];

  const dualDefault = generateGroundedDualSolution({
    budget: region.defaultBudget,
    regionId: region.id,
    lang
  });

  if (isEn) {
    return [
      `Based on your dorm stash in ${region.shortName}, here is a realistic plan:`,
      ``,
      `[Option B: Cook in Dorm] ${top.titleEn} (~$${top.costUsd.toFixed(2)}, ${top.cookTimeMinutes} mins, ${top.equipment})`,
      `Ingredients: ${(top.ingredientsEn || top.ingredients).join(', ')}`,
      `Steps: ${(top.stepsEn || top.steps).join(' ')}`,
      ``,
      `[Option A: Buy Nearby ~${dualDefault.budgetFormatted}]`,
      `${dualDefault.optionA.title} at ${dualDefault.optionA.place} (${dualDefault.optionA.breakdown}).`,
      ``,
      `Bonus Idea: You can also make ${second.titleEn} if you have an extra egg!`
    ].join('\n');
  }

  return [
    `Siap! Buat anak kos daerah ${region.shortName}, bahan itu bisa disulap jadi menu mantap tanpa keluar banyak modal:`,
    ``,
    `[Opsi B: Masak Sendiri di Kamar Kos] ${top.title} (~Rp ${top.costIdr.toLocaleString('id-ID')}, ${top.cookTimeMinutes} menit, ${top.equipment})`,
    `Bahan: ${top.ingredients.join(', ')}`,
    `Langkah: ${top.steps.join(' ')}`,
    ``,
    `[Opsi A: Beli Jadi di Sekitar Kos ~${dualDefault.budgetFormatted}]`,
    `Kalau lagi mager masak, mampir ke ${dualDefault.optionA.place} buat beli ${dualDefault.optionA.title} (${dualDefault.optionA.breakdown}).`,
    ``,
    `Tips Hemat: Kalau besok masih ada sisa bumbu, kamu juga bisa bikin ${second.title}!`
  ].join('\n');
}

/**
 * Offline keyword safety filter for custom recipe moderation.
 * @param {string} title
 * @param {string} desc
 * @param {string} steps
 * @returns {boolean}
 */
export function moderateContentOffline(title = '', desc = '', steps = '') {
  const forbiddenKeywords = [
    'judi', 'slot', 'gacor', 'judol', 'zeus', 'pragmatic',
    'manusia', 'mayat', 'bunuh', 'racun', 'sianida', 'bangsat',
    'anjing', 'kontol', 'memek', 'narkoba', 'sabu', 'ganja', 'bom'
  ];
  const rawConsolidated = `${title} ${desc} ${steps}`.toLowerCase();
  const leetNormalized = rawConsolidated
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/[^a-z\s]/g, '');

  return !forbiddenKeywords.some(
    (word) => rawConsolidated.includes(word) || leetNormalized.includes(word)
  );
}
