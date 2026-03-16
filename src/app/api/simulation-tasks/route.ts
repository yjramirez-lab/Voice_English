import { NextRequest, NextResponse } from 'next/server';
import { getLLM } from '@/lib/llm';
import { z } from 'zod';

// Schema validation
const TasksRequestSchema = z.object({
    role: z.string().optional().default('Professional'),
    industry: z.string().optional().default('General'),
    count: z.number().min(1).max(10).optional().default(3),
});

export interface SimulationTask {
    id: string;
    sender: string;
    subject: string;
    preview: string;
    type: 'Email' | 'Slack';
    urgent: boolean;
    penaltyPerMinute: number;
    deadline?: string;
    thread?: Array<{ sender: string; content: string; timestamp: string }>;
    complexity: 'Standard' | 'Executive';
}

/**
 * GET - Fetch simulation tasks
 */
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const role = searchParams.get('role') || 'Professional';
        const industry = searchParams.get('industry') || 'General';
        const count = parseInt(searchParams.get('count') || '3', 10);

        // Generate dynamic tasks using LLM
        const llm = getLLM(0.8);
        
        const prompt = `Generate ${count} realistic workplace communication tasks for a ${role} in the ${industry} industry.

Each task should be either an Email or Slack message that requires an executive response.
Include variety in urgency levels and complexity.

Return ONLY a valid JSON array with this exact structure:
[
  {
    "id": "1",
    "sender": "Name (Role)",
    "subject": "Brief subject",
    "preview": "2-3 sentence preview of the message",
    "type": "Email" or "Slack",
    "urgent": true or false,
    "penaltyPerMinute": 1-5,
    "deadline": "Optional deadline like '10:00 AM' or 'EOD'",
    "thread": [
      {"sender": "Name", "content": "Message content", "timestamp": "Time"}
    ],
    "complexity": "Standard" or "Executive"
  }
]

Make the scenarios realistic for ${industry} industry.`;

        const response = await llm.invoke(prompt);
        const rawContent = typeof response.content === 'string' 
            ? response.content 
            : JSON.stringify(response.content);

        // Extract JSON from response
        const jsonMatch = rawContent.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            // Fallback to default tasks
            return NextResponse.json({ tasks: getDefaultTasks() });
        }

        const tasks: SimulationTask[] = JSON.parse(jsonMatch[0]);
        return NextResponse.json({ tasks, dynamic: true });

    } catch (error) {
        console.error('[Simulation Tasks API Error]:', error);
        // Return fallback tasks on error
        return NextResponse.json({ tasks: getDefaultTasks(), fallback: true });
    }
}

/**
 * POST - Generate custom tasks
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const validationResult = TasksRequestSchema.safeParse(body);
        
        if (!validationResult.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validationResult.error.flatten() },
                { status: 400 }
            );
        }

        const { role, industry, count } = validationResult.data;
        
        // Call GET logic with parameters
        const llm = getLLM(0.8);
        const prompt = `Generate ${count} realistic workplace communication tasks for a ${role} in the ${industry} industry.

Return ONLY a valid JSON array matching the SimulationTask interface.
Make scenarios specific to ${industry} industry challenges.`;

        const response = await llm.invoke(prompt);
        const rawContent = typeof response.content === 'string' 
            ? response.content 
            : JSON.stringify(response.content);

        const jsonMatch = rawContent.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            return NextResponse.json({ tasks: getDefaultTasks() });
        }

        const tasks: SimulationTask[] = JSON.parse(jsonMatch[0]);
        return NextResponse.json({ tasks, dynamic: true });

    } catch (error) {
        console.error('[Simulation Tasks POST Error]:', error);
        return NextResponse.json({ tasks: getDefaultTasks(), fallback: true });
    }
}

/**
 * Fallback default tasks (previously hardcoded in simulation page)
 */
function getDefaultTasks(): SimulationTask[] {
    return [
        {
            id: '1',
            sender: 'Sarah (Director)',
            subject: 'Urgent: Project Pivot',
            preview: 'We need to discuss the architecture shift before the board meeting...',
            type: 'Email',
            urgent: true,
            penaltyPerMinute: 3,
            complexity: 'Executive',
            deadline: '10:00 AM',
            thread: [
                { sender: 'Sarah', content: "Hi Team, I'm reviewing the Q3 roadmap and I'm concerned about the legacy dependencies.", timestamp: "08:15 AM" },
                { sender: 'You', content: "Technically, we can migrate the core modules in 3 weeks, but we'd need to freeze feature development.", timestamp: "08:45 AM" },
                { sender: 'Sarah', content: "Freezing dev is a high-risk move. Can we find a hybrid approach? I need a detailed proposal by 10 AM.", timestamp: "09:05 AM" }
            ]
        },
        {
            id: '2',
            sender: 'Dev-Ops Team',
            subject: 'Inbound Request',
            preview: 'The deployment pipeline is failing nightly logic checks...',
            type: 'Slack',
            urgent: false,
            penaltyPerMinute: 1,
            complexity: 'Standard',
            thread: [
                { sender: 'Bot', content: "ALERT: Production build #492 failed: 'Uncaught TypeError: Cannot read property of undefined'.", timestamp: "02:00 AM" },
                { sender: 'Kevin (DevOps)', content: "Looks like a schema mismatch in the user-profile service. Can someone check the latest migration?", timestamp: "09:12 AM" }
            ]
        },
        {
            id: '3',
            sender: 'Client Lead',
            subject: 'Contract Negotiation',
            preview: 'Regarding the revised timeline for Phase 2 deliverables...',
            type: 'Email',
            urgent: true,
            penaltyPerMinute: 2,
            complexity: 'Executive',
            deadline: 'EOD',
            thread: [
                { sender: 'Client', content: "We're satisfied with Phase 1, but we need the analytics dashboard 2 weeks earlier than agreed.", timestamp: "Yesterday" }
            ]
        },
    ];
}
