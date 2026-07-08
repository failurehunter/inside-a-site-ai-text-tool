import type { TaskType } from './TaskType';

export interface ResultObject {
  taskType: TaskType;
  output: string;
  sourceId: string;
  provider: string;
  cached: boolean;
}
