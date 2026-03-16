import { getLLM } from '@/lib/llm';
import { BaseMessage, HumanMessage, AIMessage } from "@langchain/core/messages";
import { KnowledgeService } from "./KnowledgeService";
import { notebookService } from "./NotebookService";

/**
 * The 'Brain' of Fluidez Profesional.
 * Implements a stateful autonomous agent for professional coaching.
 * NOTE: Simplified from LangGraph StateGraph to direct LLM orchestration
 * to avoid TypeScript conflicts with @langchain/langgraph version mismatches.
 */
export interface CoachState {
    messages: BaseMessage[];
    tension: number;
    primeId: string; // Updated from industry to primeId
    corporateNotebookId?: string; // NEW: Hybrid grounding ID
    groundingContext: string[];
    corporateContext?: string; // NEW: Specific company manual grounding
}

export class AutonomousCoach {
    static async process(input: Partial<CoachState>): Promise<CoachState> {
        const primeId = input.primeId || 'general';
        const tension = input.tension ?? 5;
        const inputMessages = input.messages || [new HumanMessage("Initiate session")];
        const notebookId = input.corporateNotebookId;

        // 1. Grounding: Fetch full industry prime data + optional corporate context
        const prime = KnowledgeService.getPrimeData(primeId);
        const groundingContext = prime.vocabulary;
        let corporateGrounding = "";

        if (notebookId) {
            corporateGrounding = await notebookService.getGroundingContext(notebookId, "What are the core professional tenets?");
        }

        // 2. Interrogation: Generate challenge based on tension + grounding
        const lastUserMessage = inputMessages[inputMessages.length - 1];
        const userContent = typeof lastUserMessage.content === 'string'
            ? lastUserMessage.content
            : 'Initiate professional simulation';

        const llm = getLLM(0.8);
        let aiResponse: AIMessage;

        try {
            const promptMessages = [
                new HumanMessage(
                    `Executive simulation: Generate realistic workplace scenario.
Prime: ${prime.label} | ${prime.description}
Pressure: ${prime.pressurePoints.join(', ')} | Tone: ${prime.toneGuide}
${corporateGrounding ? `CORPORATE POLICY: ${corporateGrounding}` : ""}
Tension: ${tension}/10 (${tension >= 7 ? 'high-pressure' : tension >= 4 ? 'moderate' : 'standard'})
Jargon: ${groundingContext.slice(0, 5).join(', ')}
User: ${userContent}

Generate 2-3 sentence stakeholder message (Email/Slack) requiring executive response.
${corporateGrounding ? "MUST align with CORPORATE POLICY above." : ""}
Return ONLY message body.`
                )
            ];

            const result = await llm.invoke(promptMessages);
            aiResponse = new AIMessage(
                typeof result.content === 'string' ? result.content : JSON.stringify(result.content)
            );
        } catch {
            // Fallback scenario with prime-aware jargon
            aiResponse = new AIMessage(
                `[Tension: ${tension}] Given the current trajectory regarding ${groundingContext[0] || 'strategic alignment'}, what is your executive recommendation for the board?`
            );
        }

        // 3. Evaluate: Slightly increase pressure on each round
        const updatedTension = Math.min(10, tension + 1);

        const updatedMessages = [...inputMessages, aiResponse];

        return {
            messages: updatedMessages,
            tension: updatedTension,
            primeId,
            corporateNotebookId: notebookId,
            groundingContext,
            corporateContext: corporateGrounding
        };
    }
}
