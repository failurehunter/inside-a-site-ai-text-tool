export interface NormalizedTextObject {
  id: string;
  text: string;
  language: string;
  position: DOMRectReadOnly | null;
  score: number;
  sourceNode?: Node;
}
