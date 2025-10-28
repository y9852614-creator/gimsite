
export enum Feature {
  IMAGE_EDIT = 'IMAGE_EDIT',
  IMAGE_GENERATE = 'IMAGE_GENERATE',
  VIDEO_GENERATE_FROM_IMAGE = 'VIDEO_GENERATE_FROM_IMAGE',
  IMAGE_UNDERSTAND = 'IMAGE_UNDERSTAND',
  VIDEO_GENERATE_FROM_TEXT = 'VIDEO_GENERATE_FROM_TEXT',
  VIDEO_UNDERSTAND = 'VIDEO_UNDERSTAND',
  TTS = 'TTS',
}

export type AspectRatio = '16:9' | '9:16';

export interface FileData {
  base64: string;
  mimeType: string;
  name: string;
  url: string;
}
