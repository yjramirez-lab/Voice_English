import { promises as fs } from 'fs';
import path from 'path';
import type { KBDomain, KBLevel } from './knowledge-base';
import { withFileLock } from './file-lock';

const DIFF_MAP = path.join(process.cwd(), 'data', 'difficulty_map.json');

interface DiffEntry {
    level: KBLevel;
    avgScore: number;
    sessionCount: number;
    lastUpdated: string;
}

type DiffMap = Record<string, DiffEntry>;

async function readMap(): Promise<DiffMap> {
    try { return JSON.parse(await fs.readFile(DIFF_MAP, 'utf-8')); }
    catch { return {}; }
}

async function writeMap(map: DiffMap) {
    await fs.mkdir(path.dirname(DIFF_MAP), { recursive: true });
    await fs.writeFile(DIFF_MAP, JSON.stringify(map, null, 2));
}

function key(role: string, domain: KBDomain): string {
    return `${role.toLowerCase().slice(0, 30)}:${domain}`;
}

/**
 * Goldilocks rule:
 *   avg_score > 85%  → promote (if not already advanced)
 *   avg_score < 60%  → demote  (if not already basic)
 *   60% ≤ avg ≤ 85%  → stay
 */
export function nextLevel(current: KBLevel, avg: number): KBLevel {
    const ORDER: KBLevel[] = ['basic', 'intermediate', 'advanced'];
    const idx = ORDER.indexOf(current);
    if (avg > 85 && idx < 2) return ORDER[idx + 1];
    if (avg < 60 && idx > 0) return ORDER[idx - 1];
    return current;
}

/**
 * Get current difficulty level for a role+domain combo.
 * Defaults to 'basic' if no history.
 */
export async function getDifficultyLevel(
    role: string,
    domain: KBDomain
): Promise<KBLevel> {
    const map = await readMap();
    return map[key(role, domain)]?.level ?? 'basic';
}

/**
 * Record a session score and update the Elo-style difficulty map.
 * Returns the NEW level after assessment.
 * Uses file locking to prevent race conditions.
 */
export async function recordScore(
    role: string,
    domain: KBDomain,
    score: number // 0–100
): Promise<{ level: KBLevel; promoted: boolean; demoted: boolean; avgScore: number }> {
    return withFileLock(DIFF_MAP, async () => {
        const map = await readMap();
        const k = key(role, domain);
        const entry = map[k] ?? { level: 'basic' as KBLevel, avgScore: score, sessionCount: 0, lastUpdated: '' };

        // Rolling weighted average (new scores weight 30%)
        const newAvg = entry.sessionCount > 0
            ? Math.round(entry.avgScore * 0.7 + score * 0.3)
            : score;

        const prevLevel = entry.level;
        const newLevel = nextLevel(prevLevel, newAvg);

        map[k] = {
            level: newLevel,
            avgScore: newAvg,
            sessionCount: entry.sessionCount + 1,
            lastUpdated: new Date().toISOString(),
        };
        await writeMap(map);

        return {
            level: newLevel,
            promoted: newLevel !== prevLevel && ['basic', 'intermediate', 'advanced'].indexOf(newLevel) > ['basic', 'intermediate', 'advanced'].indexOf(prevLevel),
            demoted: newLevel !== prevLevel && ['basic', 'intermediate', 'advanced'].indexOf(newLevel) < ['basic', 'intermediate', 'advanced'].indexOf(prevLevel),
            avgScore: newAvg,
        };
    });
}

/**
 * Get the full difficulty map for SPRC analytics.
 */
export async function getFullDifficultyMap(): Promise<DiffMap> {
    return readMap();
}
