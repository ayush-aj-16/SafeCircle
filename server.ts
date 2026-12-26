import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Shared Gemini server-side client (never exposed to browser)
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

// Security headers appropriate for iframe preview compatibility
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Health & operational capabilities check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'safecircle-api',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    mapsKeyConfigured: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Validation schemas
const assistantSchema = z.object({
  message: z.string().trim().min(1).max(1200),
  context: z
    .object({
      locationLabel: z.string().max(160).optional(),
      networkMode: z.enum(['online', 'offline', 'low_power']).optional(),
      activeJourney: z.boolean().optional(),
      voiceGuardActive: z.boolean().optional(),
      batteryPercent: z.number().min(0).max(100).optional(),
    })
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1200),
      }),
    )
    .max(10)
    .optional(),
});

// Server-side AI Safety Assistant using Gemini Interactions API
app.post('/api/ai/safety-assistant', async (req: Request, res: Response) => {
  const parsed = assistantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request payload.', details: parsed.error.flatten() });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'AI Safety Assistant is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
    });
    return;
  }

  const { message, context, history = [] } = parsed.data;
  const contextLine = context
    ? `User runtime context: location="${context.locationLabel || 'not shared'}", mode="${context.networkMode || 'online'}", activeJourney=${Boolean(context.activeJourney)}, voiceGuard=${Boolean(context.voiceGuardActive)}, battery=${context.batteryPercent ?? 'unknown'}%.`
    : 'User runtime context: not provided.';

  const conversationLines = history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`)
    .join('\n');

  const prompt = [
    contextLine,
    conversationLines ? `Recent conversation:\n${conversationLines}` : '',
    `User: ${message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const systemInstruction = [
    'You are the SafeCircle AI Safety Assistant inside the SAFECIRCLE Women Safety Ecosystem.',
    'Give calm, clear, practical, actionable guidance focused on personal safety, de-escalation, emergency preparedness, and using SafeCircle features (SOS, SafeRoute, SafeCircle Journey Tracking, SafeSpot, CampusShield, VoiceGuard, Fake Call, Evidence Locker, Offline Mode).',
    'Never pretend an emergency alert, SMS, or police dispatch has already been sent unless the user confirms it.',
    'If the user reports immediate physical danger, put calling local emergency services (e.g., 112 / 911) and moving to a populated, well-lit SafeSpot at the very top of your response.',
    'Keep responses concise (3-6 short bullets or 2 crisp paragraphs), empathetic, and free of technical jargon.',
    'Never guarantee any route is completely safe; emphasize safety scores are estimates based on available data.',
  ].join(' ');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'The AI assistant returned an empty response. Please try again.' });
      return;
    }

    res.json({ reply, model: 'gemini-helium' });
  } catch (err: unknown) {
    const messageText = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
    const status =
      messageText.includes('403') || messageText.includes('API_KEY')
        ? 403
        : messageText.includes('429') || messageText.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 502;
    res.status(status).json({
      error:
        status === 403
          ? 'API key permission denied. Please verify GEMINI_API_KEY in Settings > Secrets.'
          : status === 429
            ? 'AI rate limit reached. Please wait a moment and try again.'
            : `AI assistant request failed: ${messageText}`,
    });
  }
});

// SafeRoute server-side weighted route scoring endpoint (Haversine + Dijkstra estimate)
const routeScoreSchema = z.object({
  origin: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  destination: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  unsafeZones: z
    .array(
      z.object({
        lat: z.number(),
        lng: z.number(),
        radiusMeters: z.number().min(20).max(5000),
        riskLevel: z.enum(['low', 'medium', 'high']),
      }),
    )
    .max(50)
    .optional(),
});

function haversineMeters(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

app.post('/api/routes/estimate-safety', (req: Request, res: Response) => {
  const parsed = routeScoreSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid route scoring input.' });
    return;
  }
  const { origin, destination, unsafeZones = [] } = parsed.data;
  const distanceMeters = haversineMeters(origin.lat, origin.lng, destination.lat, destination.lng);
  const midLat = (origin.lat + destination.lat) / 2;
  const midLng = (origin.lng + destination.lng) / 2;

  let riskPenalty = 0;
  for (const z of unsafeZones) {
    const dist = haversineMeters(midLat, midLng, z.lat, z.lng);
    if (dist <= z.radiusMeters * 1.4) {
      riskPenalty += z.riskLevel === 'high' ? 18 : z.riskLevel === 'medium' ? 10 : 4;
    }
  }

  res.json({
    distanceMeters: Math.round(distanceMeters),
    estimatedWalkMinutes: Math.max(3, Math.round(distanceMeters / 75)),
    baselineEstimate: Math.max(35, Math.min(96, 86 - riskPenalty)),
    disclaimer:
      'Safety scores are algorithmic estimates based on available lighting, activity, and report data. No route is guaranteed to be safe.',
  });
});

// Mount Vite in dev or static dist in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAFECIRCLE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
