
import type {
  TemplateBlockInput,
} from '../../entities/workout-template/inputs';

export interface TemplateBlockDraft {
  draftId: string;
  block: TemplateBlockInput;

  exerciseDraftIds?: string[];
}
