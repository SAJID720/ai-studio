import { HistoryItem } from './types';

// --- API Key Utility ---
export const getActiveApiKey = (): string => {
  return localStorage.getItem('gemini_active_api_key') || '';
};

// File to Base64 converter
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // remove 'data:*/*;base64,' prefix
      resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });
};

// --- Audio Decoding Utilities ---

// Decodes a base64 string into a Uint8Array.
export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Decodes raw PCM audio data into an AudioBuffer that can be played.
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- History Utility ---
const HISTORY_STORAGE_KEY = 'gemini_generation_history';

export const getHistory = (): HistoryItem[] => {
  try {
    const stored = localStorage.getItem(HISTORY_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error("Failed to load history from local storage", error);
    return [];
  }
};

export const saveHistoryItem = (item: Omit<HistoryItem, 'id' | 'timestamp'>) => {
  try {
    const history = getHistory();
    const newItem: HistoryItem = {
      ...item,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
    };
    // Keep the last 100 items to avoid excessive storage usage
    const updatedHistory = [newItem, ...history].slice(0, 100); 
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updatedHistory));
    window.dispatchEvent(new CustomEvent('historyUpdated'));
  } catch (error) {
    console.error("Failed to save history item to local storage", error);
  }
};

export const deleteHistoryItem = (id: string) => {
  const history = getHistory();
  const updatedHistory = history.filter(item => item.id !== id);
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updatedHistory));
  window.dispatchEvent(new CustomEvent('historyUpdated'));
};

export const clearHistory = () => {
  localStorage.removeItem(HISTORY_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('historyUpdated'));
};


// --- Mock Auth Utility ---
const AUTH_STORAGE_KEY = 'gemini_suite_user';

interface MockUser {
  email: string;
}

export const getCurrentUser = (): MockUser | null => {
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const signInUser = (email: string, password?: string): Promise<MockUser> => {
    // In a real app, you'd validate the password against a backend. 
    // Here, we just sign in any user.
    return new Promise((resolve) => {
        const user = { email };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
        resolve(user);
    });
};

export const signUpUser = (email: string, password?: string): Promise<MockUser> => {
    // In a real app, you'd check for existing users.
    // Here, we just create the user.
     return new Promise((resolve) => {
        const user = { email };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
        resolve(user);
    });
};

export const signOutUser = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
};
