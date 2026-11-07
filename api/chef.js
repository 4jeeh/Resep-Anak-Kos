/**
 * @fileoverview Vercel Serverless Function — /api/chef
 * Bulletproof Zero-Cost AI Gateway for Dorm Chef (Resep Anak Kos).
 *
 * Security & Cost Protections:
 * 1. Keeps GEMINI_API_KEY strictly on the server (process.env.GEMINI_API_KEY).
 * 2. Enforces 5 requests / minute / IP rate limiting via x-forwarded-for.
 * 3. Sanitizes prompts against prompt-injection and unsafe topics.
 * 4. Automatically falls back to the 115+ Regional Recipe Matrix if free-tier quota is reached.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  checkRateLimit,
  getRegionById,
  generateGroundedDualSolution,
  generateOfflineChatReply,
  moderateContentOffline
} from '../src/utils/rateLimiter.js';

const MAX_BODY_BYTES = 16384; // 16 KB max request payload

/**
 * Sanitizes user input to prevent prompt injection, control-char smuggling, and oversized payloads.
 * @param {string} input
 * @param {number} [maxLen=500]
 * @returns {string}
 */
function sanitizeInput(input = '', maxLen = 500) {
  return String(input ?? '')
    .replace(/\p{Cc}/gu, (ch) => (ch === '\n' || ch === '\r' || ch === '\t' ? ch : ''))
    .replace(/ignore\s+(all\s+)?(previous|prior|above)\s+instructions/gi, '[filtered]')
    .replace(/(?:system|developer)\s*(?:prompt|instruction|override)\s*:/gi, '[filtered]')
    .replace(/<\|(?:im_start|im_end|system|user|assistant)\|>/gi, '[filtered]')
    .slice(0, maxLen)
    .trim();
}

export async function GET() {
  return Response.json({
    service: 'Dorm Chef (Resep Anak Kos) Serverless AI Gateway',
    status: 'ok',
    model: 'gemini-2.5-flash',
    rateLimit: '5 req/min/IP',
    offlineFallbackRecipes: 115
  });
}

export async function POST(request) {
  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return Response.json(
        { ok: false, error: 'Payload too large (max 16 KB)' },
        { status: 413 }
      );
    }

    const rawText = await request.text().catch(() => '');
    if (rawText.length > MAX_BODY_BYTES) {
      return Response.json(
        { ok: false, error: 'Payload too large (max 16 KB)' },
        { status: 413 }
      );
    }

    let body = {};
    if (rawText) {
      try {
        const parsedBody = JSON.parse(rawText);
        if (parsedBody && typeof parsedBody === 'object' && !Array.isArray(parsedBody)) {
          body = parsedBody;
        }
      } catch {
        return Response.json(
          { ok: false, error: 'Invalid JSON request body' },
          { status: 400 }
        );
      }
    }

    // Prioritize platform-verified client IP headers over spoofable leftmost X-Forwarded-For
    const ip =
      request.headers.get('x-real-ip') ||
      request.headers.get('x-vercel-forwarded-for') ||
      request.headers.get('x-forwarded-for') ||
      '127.0.0.1';

    const {
      mode = 'chat',
      prompt = '',
      budget = 15000,
      region = 'jogja_solo',
      lang = 'id',
      history = [],
      recipePayload = null,
      customApiKey = ''
    } = body;

    const safeLang = lang === 'en' ? 'en' : 'id';
    const cleanCustomKey = String(customApiKey || '').trim();
    const isUsingByok = /^AIza[0-9A-Za-z_-]{31,45}$/.test(cleanCustomKey);

    // 1. Rate Limit Check (5 req/min for public pool, 20 req/min ceiling for BYOK)
    const maxAllowedPerMin = isUsingByok ? 20 : 5;
    const rateBucketKey = isUsingByok ? `byok:${ip}` : ip;
    const rateStatus = checkRateLimit(rateBucketKey, maxAllowedPerMin, 60000);
    if (!rateStatus.allowed) {
      // Even on rate limit, provide smart offline data so UI never breaks
      const fallbackData =
        mode === 'gacha'
          ? generateGroundedDualSolution({ budget, regionId: region, lang: safeLang })
          : {
              reply: generateOfflineChatReply({ prompt, regionId: region, lang: safeLang })
            };

      return Response.json(
        {
          ok: true,
          source: 'offline-ratelimit-fallback',
          rateLimited: true,
          resetInSeconds: rateStatus.resetInSeconds,
          ...fallbackData
        },
        { status: 200 }
      );
    }

    const regionInfo = getRegionById(region);
    const activeApiKey = isUsingByok ? cleanCustomKey : process.env.GEMINI_API_KEY;

    // 2. Handle Moderation Mode
    if (mode === 'moderate' && recipePayload) {
      const { title = '', desc = '', steps = '' } = recipePayload;
      const safeOffline = moderateContentOffline(title, desc, steps);
      if (!safeOffline) {
        return Response.json({ ok: true, safe: false, source: 'keyword-guard' });
      }

      if (!activeApiKey) {
        return Response.json({ ok: true, safe: true, source: 'offline-guard' });
      }

      try {
        const genAI = new GoogleGenerativeAI(activeApiKey);
        const model = genAI.getGenerativeModel({
          model: 'gemini-2.5-flash',
          systemInstruction:
            "Evaluasi apakah resep masakan ini aman. Jika mengandung unsur SARA, judi online (slot/gacor), kekerasan, atau bahan berbahaya/ilegal, jawab HANYA 'TIDAK'. Jika murni resep makanan/minuman aman, jawab HANYA 'YA'."
        });
        const res = await model.generateContent(
          `Title: ${sanitizeInput(title)}\nDesc: ${sanitizeInput(desc)}\nSteps: ${sanitizeInput(steps)}`
        );
        const txt = res.response.text().trim().toUpperCase();
        return Response.json({ ok: true, safe: txt.includes('YA'), source: 'gemini' });
      } catch (modErr) {
        console.error('Moderation Gemini fallback triggered:', modErr.message);
        return Response.json({ ok: true, safe: safeOffline, source: 'offline-fallback' });
      }
    }

    // 3. Handle Gacha Budget Mode (Dual-Solution Output)
    if (mode === 'gacha') {
      const baseGrounded = generateGroundedDualSolution({
        budget,
        regionId: region,
        lang: safeLang
      });

      if (!activeApiKey) {
        return Response.json({
          ok: true,
          source: 'offline-matrix',
          ...baseGrounded
        });
      }

      try {
        const genAI = new GoogleGenerativeAI(activeApiKey);
        const isEn = safeLang === 'en';
        const sysPrompt = isEn
          ? `You are "Dorm Chef", a realistic, empathetic, budget-savvy college dorm food advisor. The student lives in ${regionInfo.nameEn} (${regionInfo.costIndexLabelEn}). Benchmarks: Instant noodles ${regionInfo.currencySymbol}${regionInfo.benchmarks.noodlePack}, 1 Egg ${regionInfo.currencySymbol}${regionInfo.benchmarks.eggSingle}, Min street meal ${regionInfo.currencySymbol}${regionInfo.benchmarks.streetMealMin}. Return ONLY valid JSON with keys: {"optionATitle": "...", "optionAPlace": "...", "optionABreakdown": "...", "optionBTitle": "...", "optionBBreakdown": "...", "optionBSteps": "..."}. Never hallucinate unrealistic prices.`
          : `Kamu adalah "Dorm Chef (Resep Anak Kos)", asisten kuliner mahasiswa yang santai, solutif, empatik, dan paham harga riil di daerah ${regionInfo.name} (${regionInfo.costIndexLabel}). Patokan harga warung lokal: Mie instan Rp ${regionInfo.benchmarks.noodlePack}, Telur 1 butir Rp ${regionInfo.benchmarks.eggSingle}, Tempe Rp ${regionInfo.benchmarks.tempehBlock}, Sayur Rp ${regionInfo.benchmarks.greensBunch}. Kembalikan HANYA JSON valid dengan key: {"optionATitle": "...", "optionAPlace": "...", "optionABreakdown": "...", "optionBTitle": "...", "optionBBreakdown": "...", "optionBSteps": "..."}. Jangan pernah kasih saran ngasal seperti makan nasi kemarin pakai garam!`;

        const model = genAI.getGenerativeModel({
          model: 'gemini-2.5-flash',
          systemInstruction: sysPrompt
        });

        const userQuery = isEn
          ? `Budget: ${baseGrounded.budgetFormatted} in ${regionInfo.shortName}. Give 1 realistic Ready-to-Eat local meal (Option A) and 1 Cook-in-Dorm grocery breakdown (Option B).`
          : `Budget: ${baseGrounded.budgetFormatted} di daerah ${regionInfo.shortName}. Berikan 1 Opsi A (Beli Jadi di sekitar kos beserta rincian harga) dan 1 Opsi B (Masak Sendiri di kos beserta rincian harga belanja warung eceran).`;

        const result = await model.generateContent(userQuery);
        const rawOut = result.response.text().trim();
        const jsonMatch = rawOut.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const cleanField = (val, fallback) =>
            typeof val === 'string' && val.trim() ? sanitizeInput(val, 350) : fallback;

          return Response.json({
            ok: true,
            source: 'gemini-2.5-flash',
            ...baseGrounded,
            optionA: {
              label: baseGrounded.optionA.label,
              title: cleanField(parsed.optionATitle, baseGrounded.optionA.title),
              place: cleanField(parsed.optionAPlace, baseGrounded.optionA.place),
              breakdown: cleanField(parsed.optionABreakdown, baseGrounded.optionA.breakdown)
            },
            optionB: {
              label: baseGrounded.optionB.label,
              title: cleanField(parsed.optionBTitle, baseGrounded.optionB.title),
              breakdown: cleanField(parsed.optionBBreakdown, baseGrounded.optionB.breakdown),
              steps: cleanField(parsed.optionBSteps, baseGrounded.optionB.steps)
            }
          });
        }
      } catch (gachaErr) {
        console.error('Gacha Gemini fallback triggered:', gachaErr.message);
      }

      return Response.json({
        ok: true,
        source: 'offline-matrix',
        ...baseGrounded
      });
    }

    // 4. Handle Conversational Chat Mode (Dukun Dapur / Dorm Chef AI)
    const cleanPrompt = sanitizeInput(prompt);
    if (!cleanPrompt) {
      return Response.json({ ok: false, error: 'Empty prompt' }, { status: 400 });
    }

    if (!activeApiKey) {
      return Response.json({
        ok: true,
        source: 'offline-matrix',
        reply: generateOfflineChatReply({
          prompt: cleanPrompt,
          regionId: region,
          lang: safeLang
        })
      });
    }

    try {
      const genAI = new GoogleGenerativeAI(activeApiKey);
      const isEn = safeLang === 'en';
      const systemInstruction = isEn
        ? `You are "Dorm Chef", a friendly, witty, pragmatic college dorm cooking assistant.
Current Student Region: ${regionInfo.nameEn} (${regionInfo.costIndexLabelEn}).
Local Price Benchmarks: Instant Noodles ${regionInfo.currencySymbol}${regionInfo.benchmarks.noodlePack}, 1 Egg ${regionInfo.currencySymbol}${regionInfo.benchmarks.eggSingle}, Greens ${regionInfo.currencySymbol}${regionInfo.benchmarks.greensBunch}, Minimum Street Meal ${regionInfo.currencySymbol}${regionInfo.benchmarks.streetMealMin}.
Rules:
1. Whenever a user mentions a budget or money, ALWAYS give TWO realistic grounded options:
   - Option A (Buy Ready-to-Eat Nearby): Real local street/campus food at that price.
   - Option B (Cook in Your Dorm): Exact grocery item cost breakdown + short steps.
2. Never give lazy/insulting advice like "just eat plain leftover rice with soy sauce".
3. Keep answers concise (max 2 short paragraphs or bullet points). Refuse non-food/illegal topics politely.`
        : `Kamu adalah "Dukun Dapur (Dorm Chef)", sahabat kuliner anak kos Indonesia yang santai, solutif, empatik sama tanggal tua, dan menggunakan bahasa anak kos nasional yang mudah dipahami (jangan gunakan dialek daerah ekstrem yang membingungkan).
Lokasi Kos Pengguna: ${regionInfo.name} (${regionInfo.costIndexLabel}).
Patokan Harga Warung Lokal: Mie instan Rp ${regionInfo.benchmarks.noodlePack}, Telur 1 butir Rp ${regionInfo.benchmarks.eggSingle}, Tempe Rp ${regionInfo.benchmarks.tempehBlock}, Sayur ikat Rp ${regionInfo.benchmarks.greensBunch}, Makan jadi mulai Rp ${regionInfo.benchmarks.streetMealMin}.
Aturan Mutlak:
1. Setiap kali pengguna menyebut nominal uang/budget (misal "10rb", "15 ribu"), WAJIB berikan 2 solusi realistis:
   - Opsi A (Beli Jadi di Sekitar Kos): Menu warung/angkringan/warteg nyata di ${regionInfo.shortName} beserta rincian harganya.
   - Opsi B (Masak Sendiri di Kamar Kos): Rincian belanja eceran di warung (misal beli telur 1 butir + mie + sayur) beserta cara masaknya.
2. DILARANG KERAS menjawab ngasal seperti "makan nasi kemarin sama kecap/garam aja".
3. Jawab ringkas, rapi, hangat, dan solutif. Tolak pertanyaan di luar makanan/masakan atau hal ilegal.`;

      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction
      });

      const validHistory = [];
      let expectedRole = 'user';
      if (Array.isArray(history)) {
        for (const msg of history.slice(-10)) {
          const textPart = sanitizeInput(msg?.parts?.[0]?.text || '');
          if (msg?.role === expectedRole && textPart) {
            validHistory.push({
              role: msg.role,
              parts: [{ text: textPart }]
            });
            expectedRole = expectedRole === 'user' ? 'model' : 'user';
          }
        }
      }

      // Gemini SDK requires history to end with 'model' before sending a new 'user' message
      if (validHistory.length > 0 && validHistory[validHistory.length - 1].role === 'user') {
        validHistory.pop();
      }

      const chat = model.startChat({ history: validHistory });
      const result = await chat.sendMessage(cleanPrompt);
      const replyText = result.response.text();

      return Response.json({
        ok: true,
        source: 'gemini-2.5-flash',
        reply: replyText
      });
    } catch (chatErr) {
      console.error('Chat Gemini fallback triggered:', chatErr.message);
      return Response.json({
        ok: true,
        source: 'offline-matrix',
        reply: generateOfflineChatReply({
          prompt: cleanPrompt,
          regionId: region,
          lang: safeLang
        })
      });
    }
  } catch (fatalErr) {
    console.error('Serverless /api/chef fatal error:', fatalErr);
    return Response.json(
      {
        ok: true,
        source: 'offline-emergency',
        reply: generateOfflineChatReply({
          prompt: '',
          regionId: 'jogja_solo',
          lang: 'id'
        })
      },
      { status: 200 }
    );
  }
}
