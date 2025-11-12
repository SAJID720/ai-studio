import { GoogleGenAI, Modality, Type } from "@google/genai";
import { getActiveApiKey } from '../utils';

const getAiClient = () => {
    const apiKey = getActiveApiKey();
    if (!apiKey) {
        throw new Error("API Key not found. Please set an active API key in the 'API Keys' section.");
    }
    return new GoogleGenAI({ apiKey });
}

export const generateCode = async (prompt: string) => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
        systemInstruction: `You are an expert React developer specializing in TypeScript and Tailwind CSS. 
        Your task is to generate a single, complete, and functional React component file (.tsx) based on the user's request. 
        The component should be self-contained, with all necessary imports, types, and JSX. 
        Adhere to best practices for modern React, including using functional components and hooks.
        The output must be only the code, enclosed in a single markdown block (\`\`\`tsx ... \`\`\`).
        Do not include any explanatory text before or after the code block.`,
    },
  });
  return response.text;
};

export const generateApp = async (prompt: string) => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
        systemInstruction: `You are an expert React developer specializing in TypeScript and Tailwind CSS. 
        Your task is to generate a single, complete, and functional React application file (App.tsx).
        The component should be self-contained, with all necessary imports, types, and JSX, ready to be rendered by ReactDOM.
        The output must be only the code, enclosed in a single markdown block (\`\`\`tsx ... \`\`\`).
        Do not include any explanatory text before or after the code block.`,
    },
  });
  return response.text;
};

export const generateWebsite = async (prompt: string) => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
        systemInstruction: `You are a professional web developer. 
        Create a complete, single-file HTML website based on the user's prompt. 
        The file must include all necessary HTML, CSS (in a <style> tag), and JavaScript (in a <script> tag). 
        The website should be visually appealing, responsive, and functional.
        The output must be only the code, enclosed in a single markdown block (\`\`\`html ... \`\`\`).
        Do not include any explanatory text before or after the code block.`,
    },
  });
  return response.text;
};

export const convertFileContent = async (content: string, fromFormat: string, toFormat: string) => {
  const ai = getAiClient();
  const prompt = `Convert the following content from ${fromFormat} to ${toFormat}. Only return the converted content, without any explanations or markdown formatting.\n\nCONTENT:\n${content}`;
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });
  return response.text;
};


export const generateContent = async (prompt: string) => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });
  return response.text;
};

export const getCodePromptCompletion = async (prompt: string): Promise<string[]> => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `You are an expert AI assistant for a React code generation tool. Your task is to provide context-aware and actionable completion suggestions for a user's partial prompt.
The suggestions should help the user build a more detailed and complete request for a React component or application.

Based on the following partial prompt, provide up to 3 concise and relevant completion phrases.

Guidelines for suggestions:
- Focus on common development patterns in React.
- Suggest adding specific UI elements (e.g., "...with a search input and a submit button").
- Suggest functionality or state management (e.g., "...that fetches data from an API on mount").
- Suggest props and their types (e.g., "...that takes an array of items as a prop").
- Suggest styling details (e.g., "...with a responsive two-column layout").
- The completions should be short, appendable phrases.
- Do not repeat any part of the original prompt in your suggestions.

Partial Prompt: "${prompt}"`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          completions: {
            type: Type.ARRAY,
            description: 'A list of up to 3 prompt completion phrases.',
            items: {
              type: Type.STRING,
              description: 'A single, short completion phrase.',
            },
          },
        },
        required: ['completions'],
      },
      temperature: 0.4,
      topP: 0.95,
    },
  });

  const jsonText = response.text.trim();
  const jsonResponse = JSON.parse(jsonText);
  if (jsonResponse && jsonResponse.completions && Array.isArray(jsonResponse.completions)) {
    return jsonResponse.completions;
  }

  throw new Error('Failed to parse completions from the API response.');
};


export const generateImagePrompts = async (topic: string): Promise<string[]> => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Generate 3 creative and visually descriptive image generation prompts based on the topic: "${topic}".`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          prompts: {
            type: Type.ARRAY,
            description: 'A list of 3 image generation prompts.',
            items: {
              type: Type.STRING,
              description: 'A single, descriptive prompt.',
            },
          },
        },
        required: ['prompts'],
      },
    },
  });

  const jsonText = response.text.trim();
  const jsonResponse = JSON.parse(jsonText);
  if (jsonResponse && jsonResponse.prompts && Array.isArray(jsonResponse.prompts)) {
    return jsonResponse.prompts;
  }

  throw new Error('Failed to parse prompt suggestions from the API response.');
};

export const generateImage = async (prompt: string) => {
    const ai = getAiClient();
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: '1:1',
        },
    });
    return response.generatedImages[0].image.imageBytes;
};

export const editImage = async (prompt: string, imageBase64: string, mimeType: string) => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: imageBase64, mimeType } },
          { text: prompt },
        ],
      },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });
    
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }
    throw new Error("No image was generated in the response.");
};


export const generateVideo = async (prompt: string, imageBase64?: string, mimeType?: string, aspectRatio: '16:9' | '1:1' | '9:16' = '16:9') => {
  const apiKey = getActiveApiKey();
  if (!apiKey) {
      throw new Error("API Key not found. Please set an active API key in the 'API Keys' section.");
  }
  const ai = new GoogleGenAI({ apiKey });
  
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    image: imageBase64 && mimeType ? { imageBytes: imageBase64, mimeType } : undefined,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: aspectRatio
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) {
    throw new Error("Video generation did not produce a download link.");
  }

  const videoResponse = await fetch(`${downloadLink}&key=${apiKey}`);
  const videoBlob = await videoResponse.blob();
  return URL.createObjectURL(videoBlob);
};

export const generateSpeech = async (text: string) => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("No audio data returned from API.");
    }
    return base64Audio;
}