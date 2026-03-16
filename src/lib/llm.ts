import { ChatOpenAI } from "@langchain/openai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { Langfuse } from "langfuse";

/**
 * Initialize LLM with provider routing.
 * Prefers Gemini (FREE) if requested or if OpenAI key is missing.
 */
export const getLLM = (temperature = 0.7, provider = 'auto') => {
    const useGemini = provider === 'gemini' ||
        (provider === 'auto' && (!process.env.NEXT_PUBLIC_OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY === 'sk-your-openai-api-key-here'));

    if (useGemini) {
        return new ChatGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || "dummy",
            model: "gemini-2.0-flash",
            maxOutputTokens: 512,
            temperature,
        });
    }

    return new ChatOpenAI({
        openAIApiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY || "dummy",
        modelName: "gpt-4o-mini",
        temperature,
        maxTokens: 500,
    });
};

// Streaming helper for Voice AI
export const getLLMStream = async (prompt: string, onToken: (token: string) => void, temperature = 0.7) => {
    const llm = getLLM(temperature);
    const response = await llm.stream(prompt);
    for await (const chunk of response) {
        if (chunk.content) {
            onToken(chunk.content.toString());
        }
    }
};

// Initialize Langfuse for Observability - Lazy initialization to prevent boot-time crashes
let _observability: Langfuse | null = null;
export const getObservability = () => {
    if (!_observability) {
        _observability = new Langfuse({
            publicKey: process.env.NEXT_PUBLIC_LANGFUSE_PUBLIC_KEY || "dummy",
            secretKey: process.env.NEXT_PUBLIC_LANGFUSE_SECRET_KEY, // Optional in some modes, but safer if not crashing boot
            baseUrl: process.env.NEXT_PUBLIC_LANGFUSE_HOST || "https://cloud.langfuse.com",
        });
    }
    return _observability;
};

// For backward compatibility while refactoring consumers
// export const observability = getObservability();
// Note: Consumers should use getObservability() directly to avoid boot-time instantiation
