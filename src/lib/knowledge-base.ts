import { promises as fs } from 'fs';
import path from 'path';

const KB_DIR = path.join(process.cwd(), 'data', 'kb');

export type KBDomain = 'grammar' | 'vocabulary' | 'hpas' | 'nds' | 'written';
export type KBLevel = 'basic' | 'intermediate' | 'advanced';

export interface KBEntry {
    role: string;
    industry: string;
    domain: KBDomain;
    level: KBLevel;
    content: unknown;
    generatedAt: string;
    usageCount: number;
    expiresAt: string; // Regenerate after 7 days
}

function sanitize(s: string) {
    return (s || 'default').toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 40);
}

function kbPath(domain: KBDomain, level: KBLevel, role: string): string {
    return path.join(KB_DIR, domain, level, `${sanitize(role)}.json`);
}

async function ensureDir(filePath: string) {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
}

export async function getKBEntry(
    domain: KBDomain,
    level: KBLevel,
    role: string
): Promise<KBEntry | null> {
    try {
        const p = kbPath(domain, level, role);
        const raw = await fs.readFile(p, 'utf-8');
        const entry: KBEntry = JSON.parse(raw);
        // Check expiry
        if (new Date(entry.expiresAt) < new Date()) {
            return null; // expired, needs regeneration
        }
        return entry;
    } catch {
        return null; // doesn't exist yet
    }
}

export async function saveKBEntry(entry: KBEntry): Promise<void> {
    const p = kbPath(entry.domain, entry.level, entry.role);
    await ensureDir(p);
    // Increment usage if file already exists
    try {
        const existing: KBEntry = JSON.parse(await fs.readFile(p, 'utf-8'));
        entry.usageCount = (existing.usageCount || 0) + 1;
    } catch {
        entry.usageCount = 1;
    }
    await fs.writeFile(p, JSON.stringify(entry, null, 2));
}

export async function incrementUsage(
    domain: KBDomain,
    level: KBLevel,
    role: string
): Promise<void> {
    try {
        const p = kbPath(domain, level, role);
        const entry: KBEntry = JSON.parse(await fs.readFile(p, 'utf-8'));
        entry.usageCount = (entry.usageCount || 0) + 1;
        await fs.writeFile(p, JSON.stringify(entry, null, 2));
    } catch { /* silent */ }
}

export async function listCachedRoles(domain: KBDomain, level: KBLevel): Promise<string[]> {
    try {
        const dir = path.join(KB_DIR, domain, level);
        const files = await fs.readdir(dir);
        return files.filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''));
    } catch {
        return [];
    }
}
