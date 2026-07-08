import type { NormalizedTextObject } from './NormalizedTextObject';
import type { ResultObject } from './ResultObject';
import type { TaskType } from './TaskType';

export interface AIProvider {
  process(textObject: NormalizedTextObject, task: TaskType): Promise<ResultObject>;
}
