import type { UUID } from '../base';

export const ReadinessSeverity = {
  ERROR: 'ERROR',
  WARNING: 'WARNING',
} as const;

export type ReadinessSeverity =
  (typeof ReadinessSeverity)[keyof typeof ReadinessSeverity];

export interface ReadinessIssue {
  code: string;
  severity: ReadinessSeverity;
  message: string;
  blockId?: UUID;
  templateExerciseId?: UUID;
  templateSetId?: UUID;
}

export interface TemplateReadinessResult {
  isReady: boolean;
  errors: ReadinessIssue[];
  warnings: ReadinessIssue[];
}
