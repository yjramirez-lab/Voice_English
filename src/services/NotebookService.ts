import { promises as fs } from 'fs';
import path from 'path';
import { getLLM } from '@/lib/llm';
import { z } from 'zod';

// Schema definitions
const NotebookSourceSchema = z.object({
    id: z.string(),
    title: z.string(),
    type: z.enum(['text', 'url', 'file']),
    contentSnippet: z.string(),
    status: z.enum(['indexed', 'processing', 'error']),
    content: z.string().optional(),
    url: z.string().optional(),
    addedAt: z.string().optional(),
});

const CorporateNotebookSchema = z.object({
    id: z.string(),
    title: z.string(),
    industryPrimeLink: z.string().optional(),
    sources: z.array(NotebookSourceSchema).default([]),
    lastSync: z.string(),
    createdAt: z.string().optional(),
    embeddingModel: z.string().optional().default('text-embedding-3-small'),
});

export type NotebookSource = z.infer<typeof NotebookSourceSchema>;
export type CorporateNotebook = z.infer<typeof CorporateNotebookSchema>;

const DATA_DIR = path.join(process.cwd(), 'data', 'notebooks');
const NOTEBOOKS_FILE = path.join(DATA_DIR, 'index.json');

/**
 * Real NotebookService Implementation
 * Provides file-based storage with LLM-powered grounding context extraction
 * Acts as a bridge for future MCP integration
 */
class NotebookService {
    private async ensureDataDir(): Promise<void> {
        await fs.mkdir(DATA_DIR, { recursive: true });
    }

    private async readNotebooks(): Promise<CorporateNotebook[]> {
        try {
            await this.ensureDataDir();
            const raw = await fs.readFile(NOTEBOOKS_FILE, 'utf-8');
            const data = JSON.parse(raw);
            return z.array(CorporateNotebookSchema).parse(data);
        } catch {
            return [];
        }
    }

    private async writeNotebooks(notebooks: CorporateNotebook[]): Promise<void> {
        await this.ensureDataDir();
        await fs.writeFile(NOTEBOOKS_FILE, JSON.stringify(notebooks, null, 2));
    }

    private async readNotebookContent(notebookId: string, sourceId: string): Promise<string | null> {
        try {
            const contentPath = path.join(DATA_DIR, notebookId, `${sourceId}.txt`);
            return await fs.readFile(contentPath, 'utf-8');
        } catch {
            return null;
        }
    }

    private async writeNotebookContent(notebookId: string, sourceId: string, content: string): Promise<void> {
        const notebookDir = path.join(DATA_DIR, notebookId);
        await fs.mkdir(notebookDir, { recursive: true });
        const contentPath = path.join(notebookDir, `${sourceId}.txt`);
        await fs.writeFile(contentPath, content);
    }

    /**
     * Creates a new corporate notebook for grounding AI characters
     */
    async createNotebook(title: string, primeId?: string): Promise<CorporateNotebook> {
        const notebooks = await this.readNotebooks();

        const newNotebook: CorporateNotebook = {
            id: `nb-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            title,
            industryPrimeLink: primeId,
            sources: [],
            lastSync: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            embeddingModel: 'text-embedding-3-small',
        };

        notebooks.push(newNotebook);
        await this.writeNotebooks(notebooks);

        // Create notebook directory
        await fs.mkdir(path.join(DATA_DIR, newNotebook.id), { recursive: true });

        return newNotebook;
    }

    /**
     * Adds a text-based source to the specified notebook
     */
    async addTextSource(
        notebookId: string,
        title: string,
        content: string
    ): Promise<NotebookSource> {
        const notebooks = await this.readNotebooks();
        const notebook = notebooks.find(n => n.id === notebookId);

        if (!notebook) {
            throw new Error(`Notebook ${notebookId} not found`);
        }

        const sourceId = `src-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

        const source: NotebookSource = {
            id: sourceId,
            title,
            type: 'text',
            contentSnippet: content.substring(0, 200) + (content.length > 200 ? '...' : ''),
            status: 'indexed',
            content,
            addedAt: new Date().toISOString(),
        };

        // Store full content
        await this.writeNotebookContent(notebookId, sourceId, content);

        notebook.sources.push(source);
        notebook.lastSync = new Date().toISOString();
        await this.writeNotebooks(notebooks);

        return source;
    }

    /**
     * Adds a URL-based source to the specified notebook
     * Note: In production, this would fetch and parse the URL content
     */
    async addUrlSource(notebookId: string, url: string): Promise<NotebookSource> {
        const notebooks = await this.readNotebooks();
        const notebook = notebooks.find(n => n.id === notebookId);

        if (!notebook) {
            throw new Error(`Notebook ${notebookId} not found`);
        }

        const sourceId = `src-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

        // For now, store URL as placeholder - in production would fetch content
        const source: NotebookSource = {
            id: sourceId,
            title: url,
            type: 'url',
            contentSnippet: `URL source: ${url}`,
            status: 'indexed',
            url,
            addedAt: new Date().toISOString(),
        };

        notebook.sources.push(source);
        notebook.lastSync = new Date().toISOString();
        await this.writeNotebooks(notebooks);

        return source;
    }

    /**
     * Queries the notebook for company-specific context based on a user prompt
     * Uses LLM to extract relevant grounding context from stored sources
     */
    async getGroundingContext(notebookId: string, query: string): Promise<string> {
        const notebooks = await this.readNotebooks();
        const notebook = notebooks.find(n => n.id === notebookId);

        if (!notebook || notebook.sources.length === 0) {
            return '';
        }

        // Gather all content from sources
        const contents: string[] = [];
        for (const source of notebook.sources) {
            // Try to read from file first
            const fileContent = await this.readNotebookContent(notebookId, source.id);
            if (fileContent) {
                contents.push(fileContent);
            } else if (source.content) {
                contents.push(source.content);
            } else if (source.contentSnippet) {
                contents.push(source.contentSnippet);
            }
        }

        if (contents.length === 0) {
            return '';
        }

        // Use LLM to extract relevant context based on query
        const llm = getLLM(0.3); // Low temperature for consistent extraction
        const combinedContent = contents.join('\n\n---\n\n');

        const prompt = `You are a corporate policy extraction assistant.
        
COMPANY DOCUMENTS:
${combinedContent}

USER QUERY: "${query}"

Extract the most relevant policies, guidelines, or tenets from the documents above that relate to the user's query.
Return ONLY the relevant excerpts, formatted as bullet points. If nothing is relevant, return "No specific policy found."

Relevant policies:`;

        try {
            const response = await llm.invoke(prompt);
            const content = typeof response.content === 'string'
                ? response.content
                : JSON.stringify(response.content);
            return content.trim();
        } catch (error) {
            console.error('[NotebookService] Grounding context extraction failed:', error);
            // Fallback to returning content snippets
            return contents.map(c => c.substring(0, 500)).join('\n\n');
        }
    }

    /**
     * Gets a notebook by ID
     */
    async getNotebook(notebookId: string): Promise<CorporateNotebook | null> {
        const notebooks = await this.readNotebooks();
        return notebooks.find(n => n.id === notebookId) || null;
    }

    /**
     * Lists all notebooks
     */
    async listNotebooks(): Promise<CorporateNotebook[]> {
        return await this.readNotebooks();
    }

    /**
     * Deletes a notebook
     */
    async deleteNotebook(notebookId: string): Promise<boolean> {
        const notebooks = await this.readNotebooks();
        const filtered = notebooks.filter(n => n.id !== notebookId);

        if (filtered.length === notebooks.length) {
            return false; // Notebook not found
        }

        await this.writeNotebooks(filtered);

        // Delete notebook directory
        try {
            const notebookDir = path.join(DATA_DIR, notebookId);
            await fs.rm(notebookDir, { recursive: true, force: true });
        } catch {
            // Ignore directory deletion errors
        }

        return true;
    }

    /**
     * Syncs notebook with industry prime (for hybrid grounding)
     */
    async syncWithPrime(notebookId: string): Promise<boolean> {
        const notebooks = await this.readNotebooks();
        const notebook = notebooks.find(n => n.id === notebookId);

        if (!notebook || !notebook.industryPrimeLink) {
            return false;
        }

        // In production, this would fetch updated prime data
        // For now, just update the sync timestamp
        notebook.lastSync = new Date().toISOString();
        await this.writeNotebooks(notebooks);

        return true;
    }
}

export const notebookService = new NotebookService();
