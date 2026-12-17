export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { NextResponse } from 'next/server';
import connectDB from '@/config/database';
import SocialStudioUsage from '@/models/SocialStudioUsage';
import OpenAI from 'openai';
import { resolveServerSocialAccess } from '@/utils/socialServerGate';

const MONTHLY_CREDIT_LIMIT = 50;

function getCurrentMonthKey() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    if (year && month) return `${year}-${month}`;
  } catch {}
  return new Date().toISOString().slice(0, 7);
}

function formatCredits(doc, monthKey) {
  const limit = Number(doc?.limit) > 0 ? Number(doc.limit) : MONTHLY_CREDIT_LIMIT;
  const used = Math.max(0, Number(doc?.used) || 0);
  const remaining = Math.max(0, limit - used);
  return {
    month: doc?.month || monthKey,
    limit,
    used,
    remaining,
    exceeded: used >= limit,
  };
}

function buildRetouchPrompt(meta) {
  const W = Number(meta.width) || 1080;
  const H = Number(meta.height) || 1350;
  const area = meta.area || 'titles_logo';
  const userInstruction = (meta.instruction || '').trim();
  const intensityPct = meta.intensity ? Math.round(meta.intensity * 100) : 35;
  const minDepth = Math.max(16, Math.min(28, Math.round(intensityPct * 0.65)));
  const maxDepth = Math.max(22, Math.min(35, Math.round(intensityPct * 0.85)));

  return `You are an elite architectural and editorial photo retoucher for a luxury real estate brand.
Edit the provided real estate photograph (canvas ${W}x${H}) with ULTRA-DIFFUSED, INVISIBLE-EDGE GRADATION:

PRIMARY OBJECTIVE:
Create a completely natural, ultra-wide, imperceptible-edge atmospheric shadow gradation (like a soft optical graduated neutral-density filter in camera, ${minDepth}% to ${maxDepth}% subtle and luminous tonal depth at the core with a massive 600px+ Gaussian feather transition) behind the top logo area and behind the left-center headline area (focus: ${area}), while keeping the rest of the photograph (80%+ of the frame) at its exact original brightness, color, and architectural clarity.

CRITICAL RULES — DO NOT VIOLATE:
1. The gradation MUST be extremely subtle, delicate, airy, and transparent — NEVER dark, muddy, heavy, or opaque. The titles must be effortlessly legible against a softly shaded, elegant and luminous background.
2. NEVER draw visible dark ovals, circles, pills, boxes, or localized dark spots/stains! Any darkening must have an ultra-wide, 600px+ Gaussian falloff so the human eye can NEVER detect where the shadow starts or ends.
3. NEVER darken the entire photograph globally or turn a bright interior/daytime scene dark.
4. For the top logo zone, any darkening must feather smoothly from the very top edge (y=0) downward and outward with zero visible oval border on ceilings or skies.
5. NEVER draw, render, or add any text, letters, words, numbers, logos, or buttons in the image. Output ONLY the clean background photograph.
6. Preserve 100% of the real building architecture, geometry, materials, and perspective.
- User guidance: ${userInstruction}`;
}

function calculateConsumption(aiResponse, promptText, startTime) {
  const durationMs = Date.now() - startTime;
  const durationSec = Number((durationMs / 1000).toFixed(2));
  const usage = aiResponse?.usage || null;

  let textTokens = usage?.input_tokens_details?.text_tokens;
  let imageInTokens = usage?.input_tokens_details?.image_tokens;
  let inputTokens = usage?.input_tokens;
  let outputTokens = usage?.output_tokens;
  let totalTokens = usage?.total_tokens;

  if (!textTokens) {
    textTokens = Math.max(30, Math.round(promptText.length / 3.8));
  }
  if (!inputTokens) {
    imageInTokens = 380;
    inputTokens = textTokens + imageInTokens;
  } else if (!imageInTokens) {
    imageInTokens = Math.max(0, inputTokens - textTokens);
  }
  if (!outputTokens) {
    outputTokens = 439;
  }
  if (!totalTokens) {
    totalTokens = inputTokens + outputTokens;
  }

  const costText = (textTokens / 1_000_000) * 5.0;
  const costImgIn = (imageInTokens / 1_000_000) * 8.0;
  const costImgOut = (outputTokens / 1_000_000) * 30.0;
  const totalCostUSD = Number((costText + costImgIn + costImgOut).toFixed(5));
  const costFormatted = `$${totalCostUSD.toFixed(4)} USD`;

  return {
    durationMs,
    durationSec,
    tokens: {
      total: totalTokens,
      input: inputTokens,
      output: outputTokens,
      textInput: textTokens,
      imageInput: imageInTokens,
      isExact: Boolean(usage?.total_tokens),
    },
    costUSD: totalCostUSD,
    costFormatted,
  };
}

export async function GET() {
  try {
    const { access } = await resolveServerSocialAccess();
    if (!access.visible) {
      return NextResponse.json(
        { error: 'Acceso no autorizado: requiere rol superadmin o administrador autorizado' },
        { status: 401 }
      );
    }
    if (!access.enabled) {
      return NextResponse.json(
        { error: 'Módulo Social Pro no habilitado en este plan' },
        { status: 402 }
      );
    }

    await connectDB();
    const monthKey = getCurrentMonthKey();
    const doc = await SocialStudioUsage.findOne({ month: monthKey }).lean();
    return NextResponse.json(
      { credits: formatCredits(doc, monthKey) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('[SocialStudio-Retouch] Error consultando créditos:', error);
    return NextResponse.json(
      { error: 'Error al consultar créditos mensuales' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { sessionUser, access } = await resolveServerSocialAccess();
    if (!access.visible) {
      return NextResponse.json(
        { error: 'Acceso no autorizado: requiere rol superadmin o administrador autorizado' },
        { status: 401 }
      );
    }
    if (!access.enabled) {
      return NextResponse.json(
        { error: 'Módulo Social Pro no habilitado en este plan' },
        { status: 402 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'El servicio de IA no está configurado en el servidor (falta OPENAI_API_KEY)' },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const metadataStr = formData.get('metadata');
    if (!metadataStr) {
      return NextResponse.json(
        { error: 'Payload inválido: metadata no proporcionada' },
        { status: 400 }
      );
    }

    let meta;
    try {
      meta = JSON.parse(metadataStr);
    } catch {
      return NextResponse.json(
        { error: 'Metadata corrupta: no es un JSON válido' },
        { status: 400 }
      );
    }

    if (!['rr-ai-retouch-v1', 'farias-ai-retouch-v1'].includes(meta.schema)) {
      return NextResponse.json(
        { error: 'Esquema de solicitud no soportado' },
        { status: 422 }
      );
    }

    const photoFile = formData.get('source-photo.png') || formData.get('background.png');

    if (!photoFile || typeof photoFile.arrayBuffer !== 'function') {
      return NextResponse.json(
        { error: 'Se requiere source-photo.png o background.png para procesar el retoque' },
        { status: 400 }
      );
    }

    const MAX_FILE_SIZE = 15 * 1024 * 1024;
    if (photoFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'El archivo excede el tamaño máximo permitido (15MB)' },
        { status: 413 }
      );
    }

    const buf = Buffer.from(await photoFile.arrayBuffer());
    const mime = photoFile.type && photoFile.type.startsWith('image/') ? photoFile.type : 'image/jpeg';
    const ext = mime.includes('png') ? 'png' : 'jpg';

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const bgUpload = await OpenAI.toFile(buf, `background.${ext}`, { type: mime });

    const combinedPrompt = buildRetouchPrompt(meta);
    const startTime = Date.now();

    const aiResponse = await openai.images.edit({
      model: 'gpt-image-2.5-sunburst',
      image: bgUpload,
      prompt: combinedPrompt,
      size: 'auto',
      quality: 'medium',
      output_format: 'jpeg',
      output_compression: 92,
    });

    const resultImage = aiResponse?.data?.[0];
    if (!resultImage || !resultImage.b64_json) {
      return NextResponse.json(
        { error: 'El proveedor de IA no devolvió los datos de imagen esperados' },
        { status: 502 }
      );
    }

    const base64Data = resultImage.b64_json;
    const dataUrl = `data:image/jpeg;base64,${base64Data}`;

    const metrics = calculateConsumption(aiResponse, combinedPrompt, startTime);

    await connectDB();
    const monthKey = getCurrentMonthKey();
    const usageDoc = await SocialStudioUsage.findOneAndUpdate(
      { month: monthKey },
      {
        $inc: { used: 1 },
        $set: {
          lastUsedAt: new Date(),
          lastUserEmail: sessionUser?.user?.email || null,
        },
        $setOnInsert: { limit: MONTHLY_CREDIT_LIMIT },
      },
      { new: true, upsert: true }
    ).lean();

    const credits = formatCredits(usageDoc, monthKey);

    console.log(
      `[SocialStudio-Retouch] Éxito en ${metrics.durationSec}s | Tokens: ${metrics.tokens.total} | Costo: ${metrics.costFormatted} | Créditos: ${credits.used}/${credits.limit}`
    );

    return NextResponse.json({
      imageDataUrl: dataUrl,
      image_base64: base64Data,
      credits,
    });
  } catch (error) {
    console.error('[SocialStudio-Retouch] Error en procesamiento:', error);

    const status = error.status || (error.code === 'rate_limit_exceeded' ? 429 : 500);
    const clientMessage =
      error.status === 429
        ? 'Cuota o límite de peticiones de IA excedido temporalmente. Intente nuevamente en unos minutos.'
        : error.message && !error.message.includes('sk-')
          ? error.message
          : 'Error interno al procesar el retoque fotográfico.';

    return NextResponse.json({ error: clientMessage }, { status });
  }
}
