import { NotebookService } from '../NotebookService';

describe('NotebookService', () => {
    let service: NotebookService;

    beforeEach(() => {
        service = new NotebookService();
    });

    describe('createNotebook', () => {
        it('should create a notebook with valid title', async () => {
            const notebook = await service.createNotebook('Test Notebook', 'tech');
            
            expect(notebook).toBeDefined();
            expect(notebook.title).toBe('Test Notebook');
            expect(notebook.industryPrimeLink).toBe('tech');
            expect(notebook.id).toMatch(/^nb-\d+-[a-z0-9]+$/);
            expect(notebook.sources).toEqual([]);
        });

        it('should create a notebook without primeId', async () => {
            const notebook = await service.createNotebook('Simple Notebook');
            
            expect(notebook).toBeDefined();
            expect(notebook.title).toBe('Simple Notebook');
            expect(notebook.industryPrimeLink).toBeUndefined();
        });

        it('should generate unique IDs for each notebook', async () => {
            const notebook1 = await service.createNotebook('Notebook 1');
            const notebook2 = await service.createNotebook('Notebook 2');
            
            expect(notebook1.id).not.toBe(notebook2.id);
        });
    });

    describe('getGroundingContext', () => {
        it('should return empty string for non-existent notebook', async () => {
            const context = await service.getGroundingContext('non-existent-id', 'test query');
            expect(context).toBe('');
        });

        it('should return empty string for notebook without sources', async () => {
            const notebook = await service.createNotebook('Empty Notebook');
            const context = await service.getGroundingContext(notebook.id, 'test query');
            expect(context).toBe('');
        });
    });

    describe('listNotebooks', () => {
        it('should return empty array initially', async () => {
            // Clear any existing notebooks by creating fresh service
            const freshService = new NotebookService();
            const notebooks = await freshService.listNotebooks();
            expect(notebooks).toEqual([]);
        });

        it('should return all created notebooks', async () => {
            const service = new NotebookService();
            await service.createNotebook('Notebook 1');
            await service.createNotebook('Notebook 2');
            
            const notebooks = await service.listNotebooks();
            expect(notebooks.length).toBeGreaterThanOrEqual(2);
        });
    });

    describe('addTextSource', () => {
        it('should add text source to notebook', async () => {
            const notebook = await service.createNotebook('Test Notebook');
            const content = 'This is test content for the notebook.';
            
            const source = await service.addTextSource(notebook.id, 'Test Source', content);
            
            expect(source).toBeDefined();
            expect(source.title).toBe('Test Source');
            expect(source.type).toBe('text');
            expect(source.contentSnippet).toContain('This is test content');
        });

        it('should throw error for non-existent notebook', async () => {
            await expect(
                service.addTextSource('non-existent', 'Source', 'Content')
            ).rejects.toThrow('not found');
        });
    });

    describe('addUrlSource', () => {
        it('should add URL source to notebook', async () => {
            const notebook = await service.createNotebook('Test Notebook');
            const url = 'https://example.com/document';
            
            const source = await service.addUrlSource(notebook.id, url);
            
            expect(source).toBeDefined();
            expect(source.title).toBe(url);
            expect(source.type).toBe('url');
        });
    });

    describe('deleteNotebook', () => {
        it('should delete existing notebook', async () => {
            const notebook = await service.createNotebook('To Delete');
            const deleted = await service.deleteNotebook(notebook.id);
            
            expect(deleted).toBe(true);
            
            const notebooks = await service.listNotebooks();
            const found = notebooks.find(n => n.id === notebook.id);
            expect(found).toBeUndefined();
        });

        it('should return false for non-existent notebook', async () => {
            const deleted = await service.deleteNotebook('non-existent');
            expect(deleted).toBe(false);
        });
    });
});
