
export enum Module {
  Code = 'Code Generator',
  App = 'App Creator',
  Website = 'Website Creator',
  Content = 'Content Writer',
  Image = 'Image Studio',
  Video = 'Video Creator',
  Voice = 'Voice Assistant',
  FileConverter = 'File Converter',
  APIKeys = 'API Keys',
}

export interface StoredApiKey {
  name: string;
  key: string;
}

export interface SavedPrompt {
  id: string;
  name: string;
  text: string;
}

export interface HistoryItem {
  id: string;
  module: Module;
  prompt: string;
  output: string; // Can be code, text, base64 image, or video URL
  type: 'code' | 'text' | 'image' | 'video' | 'audio' | 'file';
  timestamp: string;
}
