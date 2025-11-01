
export enum ChapterStatus {
  Pending = 'pending',
  Translating = 'translating',
  Success = 'success',
  Error = 'error',
  Copied = 'copied',
}

export interface Chapter {
  id: number;
  title: string;
  originalChunks: string[];
  translatedText: string;
  status: ChapterStatus;
  isVirtual?: boolean;
}

export interface Language {
  code: string;
  name: string;
}
