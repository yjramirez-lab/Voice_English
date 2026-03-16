import { NextRequest, NextResponse } from 'next/server';
import { getLLM } from '@/lib/llm';
import { getKBEntry, saveKBEntry, incrementUsage, type KBDomain, type KBLevel } from '@/lib/knowledge-base';
import { getDifficultyLevel } from '@/lib/adaptive-difficulty';
import { z } from 'zod';

// Schema validation for adaptive content requests
const AdaptiveContentSchema = z.object({
  domain: z.enum(['grammar', 'vocabulary', 'hpas', 'nds', 'written']),
  role: z.string().optional().default('Professional'),
  industry: z.string().optional().default('General'),
  cefr: z.string().optional().default('B2'),
  forceLevel: z.enum(['basic', 'intermediate', 'advanced']).optional(),
});

// ─────────────────────────────────────────────
// LLM prompt builders per domain
// ─────────────────────────────────────────────

function buildPrompt(
  domain: KBDomain,
  level: KBLevel,
  role: string,
  industry: string,
  cefr: string
): string {
  const roleCtx = `USER PROFILE: Role: "${role}", Industry: "${industry}", Target CEFR: ${cefr}.
LEVEL: ${level}`;

  const prompts: Record<KBDomain, string> = {
    grammar: `SYSTEM: Expert ESL Curriculum Architect.
${roleCtx}

TASK: Generate 6 high-fidelity grammar exercises that simulate real-world ${role} communications.
FOCUS: ${level === 'basic' ? 'Foundational syntax and verb tenses.' : level === 'intermediate' ? 'Complex structures, modals, and conditionals.' : 'Advanced nuance: hedging, passive voice for diplomacy, and inverted structures.'}

FORMAT: JSON ONLY.
{
  "exercises": [
    {
      "id": "g1",
      "question": "A scenario-based question where the user chooses the linguistically correct option.",
      "options": ["...", "...", "...", "..."],
      "correctAnswer": "...",
      "explanation": "Why this is correct AND why it matters for a ${role} in ${industry}."
    }
  ]
}`,

    vocabulary: `SYSTEM: Lexicographer for Professional Communications.
${roleCtx}

TASK: Generate 6 vocabulary exercises covering terminology, phrasal verbs, and collocations used by a ${role}.
NUANCE: Avoid generic "business" words. Use industry-specific jargon from ${industry}.

FORMAT: JSON ONLY.
{
  "exercises": [
    {
      "id": "v1",
      "question": "A context-rich fill-in-the-blank or selection.",
      "options": ["...", "...", "...", "..."],
      "correctAnswer": "...",
      "explanation": "Definition + Usage hint for ${role}."
    }
  ]
}`,

    hpas: `SYSTEM: Adversarial Scenario Designer (Executive Training).
${roleCtx}

TASK: Generate 5 high-pressure simulation scenarios.
SCENARIO REQUIREMENTS:
1. Must be high-stakes (e.g., funding lost, project late, client angry).
2. The initial adversary line must be sharp and demand immediate verbal recovery.

FORMAT: JSON ONLY.
{
  "scenarios": [
    {
      "id": "s1",
      "title": "Short descriptive title",
      "context": "The setup (2 sentences).",
      "openingChallenge": "The aggressive first line from the AI adversary.",
      "persona": "skeptic|devils-advocate|impatient",
      "pressurePoints": ["logical flaw", "time pressure", "data gap"]
    }
  ]
}`,

    nds: `SYSTEM: Phonetician & Shadowing Coach.
${roleCtx}

TASK: Generate 10 shadowing strings.
LENGTH RULES: ${level === 'basic' ? '8-12 words' : level === 'intermediate' ? '13-18 words' : '19-25 words'}.
PHONETIC FOCUS: intonation, stress patterns, and rhythmic chunking used by native-level speakers.

FORMAT: JSON ONLY.
{
  "phrases": [
    {
      "id": "p1",
      "text": "The phrase the user will shadow.",
      "focus": "intonation|stress|rhythm|linking",
      "keyWords": ["phonetically important word 1", "2"],
      "tip": "Coaching tip for mouth position or pitch variation."
    }
  ]
}`,

    written: `SYSTEM: Business Writing Mastery Coach.
${roleCtx}

TASK: Generate 4 writing challenges (Emails, Slack, Reports).
SITUATIONS: Standard ${role} correspondence in ${industry}.

FORMAT: JSON ONLY.
{
  "scenarios": [
    {
      "id": "w1",
      "title": "Title",
      "context": "Scenario background.",
      "task": "Specific writing instruction.",
      "tone": "formal|assertive|diplomatic",
      "keyPhrases": ["expected professional phrase"],
      "wordTarget": 60
    }
  ]
}`,
  };

  return prompts[domain];
}

// ─────────────────────────────────────────────
// ROUTE
// ─────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Validate request body
    const validationResult = AdaptiveContentSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validationResult.error.flatten() },
        { status: 400 }
      );
    }

    const { domain, role = 'Professional', industry = 'General', cefr = 'B2', forceLevel } = validationResult.data;

    if (!domain) return NextResponse.json({ error: 'domain required' }, { status: 400 });

    // 1. Determine difficulty level from Elo map
    const level: KBLevel = forceLevel ?? await getDifficultyLevel(role, domain);

    // 2. Check KB cache
    const cached = await getKBEntry(domain, level, role);
    if (cached) {
      await incrementUsage(domain, level, role);
      return NextResponse.json({
        ...cached.content as object,
        _meta: { level, fromCache: true, role, domain, usageCount: cached.usageCount },
      });
    }

    // 3. Generate via LLM
    const llm = getLLM();
    const prompt = buildPrompt(domain, level, role, industry, cefr);
    const response = await llm.invoke(prompt);
    const raw = typeof response.content === 'string'
      ? response.content.trim().replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim()
      : '{}';

    let content: unknown;
    try {
      content = JSON.parse(raw);
    } catch {
      return NextResponse.json({ error: 'LLM parse failed', raw }, { status: 500 });
    }

    // 4. Save to KB cache (expires in 7 days)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await saveKBEntry({
      role,
      industry,
      domain,
      level,
      content,
      generatedAt: new Date().toISOString(),
      usageCount: 1,
      expiresAt,
    });

    return NextResponse.json({
      ...(content as object),
      _meta: { level, fromCache: false, role, domain, usageCount: 1 },
    });

  } catch (error) {
    console.error('[adaptive-content error]:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
