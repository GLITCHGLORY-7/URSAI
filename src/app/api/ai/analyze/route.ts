import { NextResponse } from "next/server";
import { z } from "zod";
import { GeminiRecommendationSchema } from "@/decision-engine/decisionEngine";

export const maxDuration = 15;

const AnalyzeRequestSchema = z.object({
  category: z.string(),
  locationName: z.string(),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  affectedPeople: z.number().min(0).max(500),
  weather: z.string(),
  trafficCondition: z.string(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, fallback: true, error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    if (!apiKey) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        aiStatus: "DEGRADED",
        reason: "GEMINI_API_KEY not configured on server; deterministic fallback active.",
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const prompt = `You are URSAI's Central Urban Emergency Intelligence Advisor for Chennai, India.
Analyze this simulated incident and return ONLY valid JSON matching this schema:
{
  "recommendedDepartments": array of 1..12 from ["EMS","POLICE","FIRE_RESCUE","TRAFFIC","HOSPITAL","DISASTER_MANAGEMENT","PUBLIC_WORKS","ELECTRICITY","WATER_SEWERAGE","WEATHER_ENV","EMERGENCY_COMMS","CITY_ADMIN"],
  "riskSummary": string (concise, max 300 chars),
  "explanation": string (why these departments are needed, max 500 chars),
  "priorityBoost": number between -10 and 20
}
Incident: ${JSON.stringify(parsed.data)}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        aiStatus: "DEGRADED",
        reason: `Gemini API returned HTTP ${res.status}; deterministic fallback active.`,
      });
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error("Empty Gemini response");
    }

    const jsonParsed = JSON.parse(rawText);
    const validated = GeminiRecommendationSchema.safeParse(jsonParsed);
    if (!validated.success) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        aiStatus: "DEGRADED",
        reason: "Gemini output failed Zod schema validation; deterministic fallback active.",
      });
    }

    return NextResponse.json({
      ok: true,
      fallback: false,
      aiStatus: "READY",
      model,
      recommendation: validated.data,
    });
  } catch {
    return NextResponse.json({
      ok: false,
      fallback: true,
      aiStatus: "DEGRADED",
      reason: "Gemini request failed or timed out; deterministic fallback active.",
    });
  }
}
