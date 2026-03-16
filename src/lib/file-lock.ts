import { promises as fs } from 'fs';
import path from 'path';

const LOCKS_DIR = path.join(process.cwd(), 'data', '.locks');

/**
 * File-based lock manager for concurrency-safe writes
 * Prevents race conditions when multiple requests write to the same file
 */
export class FileLock {
    private lockPath: string;
    private lockId: string;

    constructor(filePath: string) {
        const lockFileName = path.basename(filePath) + '.lock';
        this.lockPath = path.join(LOCKS_DIR, lockFileName);
        this.lockId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Ensure locks directory exists
     */
    private async ensureLocksDir(): Promise<void> {
        await fs.mkdir(LOCKS_DIR, { recursive: true });
    }

    /**
     * Acquire lock with timeout
     * @param timeout - Maximum time to wait for lock in ms (default: 5000ms)
     * @returns true if lock acquired, false if timeout
     */
    async acquire(timeout: number = 5000): Promise<boolean> {
        await this.ensureLocksDir();
        
        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
            try {
                // Try to create lock file exclusively
                await fs.writeFile(this.lockPath, this.lockId, { flag: 'wx' });
                return true;
            } catch (error: unknown) {
                const err = error as NodeJS.ErrnoException;
                if (err.code === 'EEXIST') {
                    // Lock exists, check if it's stale
                    const isStale = await this.isLockStale();
                    if (isStale) {
                        // Remove stale lock and try again
                        try {
                            await fs.unlink(this.lockPath);
                        } catch {
                            // Ignore unlink errors
                        }
                    }
                    // Wait before retrying
                    await this.sleep(50);
                } else {
                    // Unexpected error
                    throw error;
                }
            }
        }
        
        return false; // Timeout
    }

    /**
     * Release lock
     */
    async release(): Promise<void> {
        try {
            const lockContent = await fs.readFile(this.lockPath, 'utf-8');
            if (lockContent === this.lockId) {
                await fs.unlink(this.lockPath);
            }
        } catch {
            // Lock already released or doesn't exist
        }
    }

    /**
     * Check if lock is stale (older than 30 seconds)
     */
    private async isLockStale(): Promise<boolean> {
        try {
            const stats = await fs.stat(this.lockPath);
            const age = Date.now() - stats.mtimeMs;
            return age > 30000; // 30 seconds
        } catch {
            return true; // Assume stale if can't stat
        }
    }

    /**
     * Sleep helper
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Execute function with lock
     * @param fn - Function to execute while holding lock
     * @param timeout - Lock acquisition timeout
     */
    async withLock<T>(fn: () => Promise<T>, timeout: number = 5000): Promise<T> {
        const acquired = await this.acquire(timeout);
        if (!acquired) {
            throw new Error(`Failed to acquire lock for ${this.lockPath} within ${timeout}ms`);
        }
        
        try {
            return await fn();
        } finally {
            await this.release();
        }
    }
}

/**
 * Get lock for a file path
 */
export function getLock(filePath: string): FileLock {
    return new FileLock(filePath);
}

/**
 * Execute file operation with automatic locking
 */
export async function withFileLock<T>(
    filePath: string,
    operation: () => Promise<T>,
    timeout: number = 5000
): Promise<T> {
    const lock = getLock(filePath);
    return lock.withLock(operation, timeout);
}
