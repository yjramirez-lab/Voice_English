export interface ContextPrime {
    id: string;
    label: string;
    icon: string;
    description: string;
    vocabulary: string[];
    pressurePoints: string[];
    toneGuide: string;
}

export const ENTERPRISE_PRIMES: Record<string, ContextPrime> = {
    'm-a-tech': {
        id: 'm-a-tech',
        label: 'M&A Tech',
        icon: 'merge',
        description: 'Strategic acquisitions and technical due diligence.',
        vocabulary: ['Synergy realization', 'Accretive earnings', 'Technical debt audit', 'Post-merger integration', 'IP assessment'],
        pressurePoints: ['Tight integration deadlines', 'Culture clash between engineering teams', 'Conflicting stakeholder interests'],
        toneGuide: 'Decisive, analytical, and highly efficiency-oriented.'
    },
    'pharma': {
        id: 'pharma',
        label: 'Pharma',
        icon: 'vaccines',
        description: 'Clinical trials, regulatory hurdles, and R&D pipelines.',
        vocabulary: ['Phase III efficacy', 'Pharmacovigilance', 'FDA submission pathway', 'IND enablements', 'Bio-equivalence'],
        pressurePoints: ['Safety signal complications', 'Patent cliff anxieties', 'Regulatory non-compliance risks'],
        toneGuide: 'Precise, risk-conscious, and compliant.'
    },
    'vc': {
        id: 'vc',
        label: 'Venture Capital',
        icon: 'trending_up',
        description: 'Funding rounds, valuation models, and growth metrics.',
        vocabulary: ['Liquidity preference', 'Anti-dilution triggers', 'Burn-multiple efficiency', 'TAM expansion', 'Exit trajectory'],
        pressurePoints: ['Down-round negotiations', 'Board of Directors friction', 'Competitive term sheets'],
        toneGuide: 'Visionary but skeptical, metrics-focused, and fast-paced.'
    },
    'general': {
        id: 'general',
        label: 'General Corporate',
        icon: 'corporate_fare',
        description: 'Standard executive and leadership scenarios.',
        vocabulary: ['Stakeholder alignment', 'Strategic roadmap', 'ROI optimization', 'Core competency', 'Cross-functional ops'],
        pressurePoints: ['Budget reallocation', 'Resource constraints', 'Quarterly performance gaps'],
        toneGuide: 'Professional, collaborative, and results-oriented.'
    }
};
