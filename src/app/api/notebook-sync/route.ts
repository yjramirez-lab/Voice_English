import { NextRequest, NextResponse } from 'next/server';
import { notebookService } from '@/services/NotebookService';
import { z } from 'zod';

// Schema validation
const CreateNotebookSchema = z.object({
    title: z.string().min(1, 'Title is required'),
    primeId: z.string().optional(),
});

const AddSourceSchema = z.object({
    notebookId: z.string(),
    title: z.string().min(1, 'Title is required'),
    content: z.string().optional(),
    url: z.string().optional(),
    type: z.enum(['text', 'url', 'file']),
});

const QuerySchema = z.object({
    notebookId: z.string(),
    query: z.string().min(1, 'Query is required'),
});

/**
 * GET - List all notebooks or get a specific one
 */
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const notebookId = searchParams.get('id');

        if (notebookId) {
            const notebook = await notebookService.getNotebook(notebookId);
            if (!notebook) {
                return NextResponse.json({ error: 'Notebook not found' }, { status: 404 });
            }
            return NextResponse.json(notebook);
        }

        const notebooks = await notebookService.listNotebooks();
        return NextResponse.json({ notebooks });

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('[Notebook Sync GET Error]:', errorMessage);
        return NextResponse.json({ error: 'Failed to fetch notebooks' }, { status: 500 });
    }
}

/**
 * POST - Create notebook, add source, or query
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { action } = body;

        // Route based on action
        switch (action) {
            case 'create': {
                const validationResult = CreateNotebookSchema.safeParse(body);
                if (!validationResult.success) {
                    return NextResponse.json(
                        { error: 'Invalid request', details: validationResult.error.flatten() },
                        { status: 400 }
                    );
                }

                const { title, primeId } = validationResult.data;
                const notebook = await notebookService.createNotebook(title, primeId);
                return NextResponse.json({ success: true, notebook });
            }

            case 'addSource': {
                const validationResult = AddSourceSchema.safeParse(body);
                if (!validationResult.success) {
                    return NextResponse.json(
                        { error: 'Invalid request', details: validationResult.error.flatten() },
                        { status: 400 }
                    );
                }

                const { notebookId, title, content, url, type } = validationResult.data;

                let source;
                if (type === 'text' && content) {
                    source = await notebookService.addTextSource(notebookId, title, content);
                } else if (type === 'url' && url) {
                    source = await notebookService.addUrlSource(notebookId, url);
                } else {
                    return NextResponse.json(
                        { error: 'Invalid source type or missing content/url' },
                        { status: 400 }
                    );
                }

                return NextResponse.json({ success: true, source });
            }

            case 'query': {
                const validationResult = QuerySchema.safeParse(body);
                if (!validationResult.success) {
                    return NextResponse.json(
                        { error: 'Invalid request', details: validationResult.error.flatten() },
                        { status: 400 }
                    );
                }

                const { notebookId, query } = validationResult.data;
                const context = await notebookService.getGroundingContext(notebookId, query);
                return NextResponse.json({ context, query });
            }

            case 'sync': {
                const { notebookId } = z.object({ notebookId: z.string() }).parse(body);
                const synced = await notebookService.syncWithPrime(notebookId);
                return NextResponse.json({ success: synced });
            }

            case 'delete': {
                const { notebookId } = z.object({ notebookId: z.string() }).parse(body);
                const deleted = await notebookService.deleteNotebook(notebookId);
                return NextResponse.json({ success: deleted });
            }

            default:
                return NextResponse.json(
                    { error: 'Invalid action. Use: create, addSource, query, sync, or delete' },
                    { status: 400 }
                );
        }

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('[Notebook Sync POST Error]:', errorMessage);
        return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
    }
}
