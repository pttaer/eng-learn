// web/src/core/adversary/mutation-engine.ts
import { CognitiveBottleneck, BottleneckMutationStage } from './types';
import { t } from '../i18n';

export interface AdversaryChallenge {
  bottleneckId: string;
  stage: BottleneckMutationStage;
  instruction: string;
  prompt: string;
  expectedAnswer: string;
  options?: string[];
  timeLimitSec: number;
  socraticContext: string;
}

const STAGE_CONFIGS: Record<BottleneckMutationStage, {
  instruction: () => string;
  prompt: (p: string) => string;
  timeLimitSec: number;
  context: (b: CognitiveBottleneck) => string;
}> = {
  isolation: {
    instruction: () => t('adversary.iso_inst', undefined, 'Spot the Error: Find and fix the grammar mistake.'),
    prompt: p => p,
    timeLimitSec: 15,
    context: b => t('adversary.iso_ctx', { count: b.failCount }, `History: You slipped on this pattern ${b.failCount} times.`)
  },
  permutation: {
    instruction: () => t('adversary.perm_inst', undefined, 'Sentence Shift: The pattern is now inside a formal subordinate clause.'),
    prompt: p => t('adversary.perm_prompt', { prompt: p }, `Rewrite or complete without the usual slip: "${p}"`),
    timeLimitSec: 20,
    context: () => t('adversary.perm_ctx', undefined, 'Stage 2: Use the pattern in a new structure.')
  },
  cross_skill: {
    instruction: () => t('adversary.cross_inst', undefined, 'Speed Check: Use the correct pattern under time pressure.'),
    prompt: p => p,
    timeLimitSec: 10,
    context: () => t('adversary.cross_ctx', undefined, 'Stage 3: Final check to clear this recurring mistake.')
  }
};

export class MutationEngine {
  public static generateChallenge(bottleneck: CognitiveBottleneck): AdversaryChallenge {
    const cfg = STAGE_CONFIGS[bottleneck.mutationStage];
    return {
      bottleneckId: bottleneck.id,
      stage: bottleneck.mutationStage,
      instruction: cfg.instruction(),
      prompt: cfg.prompt(bottleneck.basePrompt),
      expectedAnswer: bottleneck.expectedAnswer,
      timeLimitSec: cfg.timeLimitSec,
      socraticContext: cfg.context(bottleneck)
    };
  }
}

