import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { z } from "zod";

const LOG_PATH = path.join(process.cwd(), "data", "session_logs.json");

const SessionSchema = z.object({
    module: z.string(),
    metrics: z.object({
        score: z.number(),
    }),
});

type Session = z.infer<typeof SessionSchema>;

export async function GET() {
    try {
        if (!fs.existsSync(LOG_PATH)) {
            return NextResponse.json({ trajectory: "Fundamentals", logic: "No session data found. Starting base trajectory." });
        }

        const rawData = JSON.parse(fs.readFileSync(LOG_PATH, "utf8"));
        const rawSessions = rawData.sessions || [];

        // Validate and filter sessions
        const sessions: Session[] = rawSessions
            .map((s: unknown) => SessionSchema.safeParse(s))
            .filter((res): res is { success: true; data: Session } => res.success)
            .map((res) => res.data);

        if (sessions.length < 3) {
            return NextResponse.json({ trajectory: "Establishing Baseline", logic: "Insufficient data for agentic analysis." });
        }

        // --- AGENTIC ANALYSIS LOGIC (To be expanded in next steps) ---
        // Logic: Identify lowest average dimension over last 5 sessions
        const recentSims = sessions.filter((s: Session) => s.module === 'simulation').slice(-5);

        let trajectory = "Stable Growth";
        let reason = "Maintaining current training balance.";

        if (recentSims.length > 0) {
            const latest = recentSims[recentSims.length - 1];
            // Simplistic analysis for scaffolding:
            if (latest.metrics.score < 70) {
                trajectory = "Intensive Fundamentals";
                reason = "Performance dip detected in recent simulation. Prioritizing core structure.";
            } else if (latest.metrics.score > 85) {
                trajectory = "High-Pressure Conversational";
                reason = "Mastery demonstrated. Shifting to Stress-mode scenarios.";
            }
        }

        return NextResponse.json({
            trajectory,
            reason,
            analysisDate: new Date().toISOString()
        });

    } catch (error) {
        console.error("Career Agent Failure:", error);
        return NextResponse.json({ error: "Internal Agent Error" }, { status: 500 });
    }
}
