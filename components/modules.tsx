
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { generateCode, generateApp, generateWebsite, convertFileContent, generateContent, generateImage, editImage, generateVideo, generateSpeech, generateImagePrompts, getCodePromptCompletion } from '../services/geminiService';
import { fileToBase64, decode, decodeAudioData, saveHistoryItem } from '../utils';
import { StoredApiKey, SavedPrompt, Module } from '../types';
import { Spinner, CodeBlock, Tooltip } from './ui';

// --- Base Module Layout ---
interface ModuleContainerProps {
  title: string;
  children: React.ReactNode;
}
const ModuleContainer: React.FC<ModuleContainerProps> = ({ title, children }) => (
  <div className="p-4 sm:p-6 md:p-8 h-full overflow-y-auto text-slate-800 dark:text-slate-100">
    <h1 className="text-3xl font-bold mb-6 text-fuchsia-600 dark:text-fuchsia-400">{title}</h1>
    <div className="space-y-6">
      {children}
    </div>
  </div>
);

// --- Saved Prompts Manager (New Component) ---
interface SavedPromptsManagerProps {
  storageKey: string;
  currentPrompt: string;
  onUsePrompt: (promptText: string) => void;
}

const SavedPromptsManager: React.FC<SavedPromptsManagerProps> = ({ storageKey, currentPrompt, onUsePrompt }) => {
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([]);
  const [promptName, setPromptName] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setSavedPrompts(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Failed to load prompts from local storage", error);
    }
  }, [storageKey]);

  const saveToLocalStorage = (prompts: SavedPrompt[]) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(prompts));
    } catch (error) {
      console.error("Failed to save prompts to local storage", error);
    }
  };

  const handleSavePrompt = () => {
    if (!promptName.trim() || !currentPrompt.trim()) return;

    const newPrompt: SavedPrompt = {
      id: Date.now().toString(),
      name: promptName.trim(),
      text: currentPrompt,
    };
    
    const updatedPrompts = [...savedPrompts, newPrompt];
    setSavedPrompts(updatedPrompts);
    saveToLocalStorage(updatedPrompts);
    setPromptName('');
  };

  const handleDeletePrompt = (id: string) => {
    const updatedPrompts = savedPrompts.filter(p => p.id !== id);
    setSavedPrompts(updatedPrompts);
    saveToLocalStorage(updatedPrompts);
  };
  
  const ChevronIcon = ({ expanded }: { expanded: boolean }) => (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="o 0 24 24" strokeWidth={1.5} stroke="currentColor" className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
      </svg>
  );

  return (
    <div className="bg-slate-200 dark:bg-slate-800 rounded-lg">
      <button onClick={() => setIsExpanded(!isExpanded)} className="w-full flex justify-between items-center p-3 text-left font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-300/50 dark:hover:bg-slate-700/50 rounded-lg transition-colors">
        <span>Saved Prompts</span>
        <ChevronIcon expanded={isExpanded} />
      </button>
      {isExpanded && (
        <div className="p-4 border-t border-slate-300 dark:border-slate-700">
          <div className="mb-4">
            <h3 className="text-md font-semibold text-slate-600 dark:text-slate-300 mb-2">Save Current Prompt</h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={promptName}
                onChange={(e) => setPromptName(e.target.value)}
                placeholder="Enter a name for this prompt"
                className="flex-grow p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
              />
              <button
                onClick={handleSavePrompt}
                disabled={!promptName.trim() || !currentPrompt.trim()}
                className="px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-500 disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 dark:disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
              >
                Save
              </button>
            </div>
          </div>
          <div>
             <h3 className="text-md font-semibold text-slate-600 dark:text-slate-300 mb-2">Load a Prompt</h3>
            {savedPrompts.length > 0 ? (
              <ul className="space-y-2 max-h-40 overflow-y-auto">
                {savedPrompts.map(prompt => (
                  <li key={prompt.id} className="flex justify-between items-center p-2 bg-slate-100 dark:bg-slate-700/50 rounded-md">
                    <span className="text-slate-700 dark:text-slate-300 truncate" title={prompt.name}>{prompt.name}</span>
                    <div className="flex space-x-2 flex-shrink-0">
                      <Tooltip content="Use this prompt" position="top">
                        <button onClick={() => onUsePrompt(prompt.text)} className="text-sm px-3 py-1 bg-fuchsia-600 hover:bg-fuchsia-700 rounded-md text-white transition-colors">Use</button>
                      </Tooltip>
                      <Tooltip content="Delete this prompt" position="top">
                        <button onClick={() => handleDeletePrompt(prompt.id)} className="text-sm px-3 py-1 bg-red-600/50 hover:bg-red-600/80 rounded-md text-white transition-colors">Delete</button>
                      </Tooltip>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500 dark:text-slate-400 text-sm">No prompts saved yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// --- Code Generator ---
export const CodeGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [completions, setCompletions] = useState<string[]>([]);
  const [isFetchingCompletions, setIsFetchingCompletions] = useState(false);
  const debounceTimeoutRef = useRef<number | null>(null);

  const handleSubmit = async () => {
    if (!prompt) return;
    setCompletions([]);
    setIsLoading(true);
    setError(null);
    setCode('');
    try {
      const result = await generateCode(prompt);
      const cleanedResult = result.replace(/^```tsx\n|```$/g, '');
      setCode(cleanedResult);
      saveHistoryItem({ module: Module.Code, prompt, output: cleanedResult, type: 'code' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchCompletions = useCallback(async () => {
    if (!prompt || prompt.trim().length < 15) {
      setCompletions([]);
      return;
    }
    setIsFetchingCompletions(true);
    try {
      const result = await getCodePromptCompletion(prompt);
      setCompletions(result);
    } catch (e) {
      console.error("Failed to fetch completions:", e);
      setCompletions([]);
    } finally {
      setIsFetchingCompletions(false);
    }
  }, [prompt]);

  useEffect(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    debounceTimeoutRef.current = window.setTimeout(() => {
      fetchCompletions();
    }, 700);

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [prompt, fetchCompletions]);

  const handleUseCompletion = (completion: string) => {
    setPrompt(prev => (prev.trim() + ' ' + completion).trim());
    setCompletions([]);
  };

  return (
    <ModuleContainer title="Code Generator">
        <p className="text-slate-600 dark:text-slate-400">Describe the component you want to build. Start typing and AI will suggest ways to complete your prompt.</p>
        <div>
           <div className="relative">
              <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., A responsive pricing table component with three tiers..."
                  className="w-full h-40 p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-fuchsia-500 focus:outline-none transition-shadow"
              />
              {(isFetchingCompletions || completions.length > 0) && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-lg list-none p-0 overflow-hidden">
                      {isFetchingCompletions && !completions.length && (
                          <div className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400 flex items-center">
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-fuchsia-500 mr-2"></div>
                              <span>Getting suggestions...</span>
                          </div>
                      )}
                      {completions.length > 0 && (
                          <ul>
                              {completions.map((completion, index) => (
                                  <li
                                      key={index}
                                      onMouseDown={(e) => { e.preventDefault(); handleUseCompletion(completion); }}
                                      className="px-3 py-2 text-sm cursor-pointer text-slate-700 dark:text-slate-300 hover:bg-fuchsia-50 dark:hover:bg-slate-700 transition-colors border-b border-slate-200 dark:border-slate-700/50 last:border-b-0"
                                  >
                                      {completion}
                                  </li>
                              ))}
                          </ul>
                      )}
                  </div>
              )}
            </div>
           <div className="mt-4">
            <SavedPromptsManager
              storageKey="gemini_code_prompts"
              currentPrompt={prompt}
              onUsePrompt={setPrompt}
            />
          </div>
        </div>
        <button
            onClick={handleSubmit}
            disabled={isLoading || !prompt}
            className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
        >
            {isLoading ? 'Generating...' : 'Generate Code'}
        </button>
        {isLoading && <Spinner />}
        {error && <p className="text-red-500 dark:text-red-400">{error}</p>}
        {code && <CodeBlock code={code} />}
    </ModuleContainer>
  );
};

// --- App Creator ---
export const AppCreator: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [appCode, setAppCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [completions, setCompletions] = useState<string[]>([]);
  const [isFetchingCompletions, setIsFetchingCompletions] = useState(false);
  const debounceTimeoutRef = useRef<number | null>(null);

  const handleSubmit = async () => {
    if (!prompt) return;
    setCompletions([]);
    setIsLoading(true);
    setError(null);
    setAppCode('');
    try {
      const result = await generateApp(prompt);
      const cleanedResult = result.replace(/^```tsx\n|```$/g, '');
      setAppCode(cleanedResult);
      saveHistoryItem({ module: Module.App, prompt, output: cleanedResult, type: 'code' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!appCode) return;
    const blob = new Blob([appCode], { type: 'text/typescript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'App.tsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const fetchCompletions = useCallback(async () => {
    if (!prompt || prompt.trim().length < 15) {
      setCompletions([]);
      return;
    }
    setIsFetchingCompletions(true);
    try {
      const result = await getCodePromptCompletion(prompt);
      setCompletions(result);
    } catch (e) {
      console.error("Failed to fetch completions:", e);
      setCompletions([]);
    } finally {
      setIsFetchingCompletions(false);
    }
  }, [prompt]);

  useEffect(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    debounceTimeoutRef.current = window.setTimeout(() => {
      fetchCompletions();
    }, 700);

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [prompt, fetchCompletions]);

  const handleUseCompletion = (completion: string) => {
    setPrompt(prev => (prev.trim() + ' ' + completion).trim());
    setCompletions([]);
  };

  return (
    <ModuleContainer title="App Creator">
      <p className="text-slate-600 dark:text-slate-400">Describe the single-page application you want to build. Start typing and AI will suggest ways to complete your prompt.</p>
      <div>
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., A simple todo list application with a text input and a list of tasks..."
            className="w-full h-40 p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-fuchsia-500 focus:outline-none transition-shadow"
          />
           {(isFetchingCompletions || completions.length > 0) && (
              <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-lg list-none p-0 overflow-hidden">
                  {isFetchingCompletions && !completions.length && (
                      <div className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400 flex items-center">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-fuchsia-500 mr-2"></div>
                          <span>Getting suggestions...</span>
                      </div>
                  )}
                  {completions.length > 0 && (
                      <ul>
                          {completions.map((completion, index) => (
                              <li
                                  key={index}
                                  onMouseDown={(e) => { e.preventDefault(); handleUseCompletion(completion); }}
                                  className="px-3 py-2 text-sm cursor-pointer text-slate-700 dark:text-slate-300 hover:bg-fuchsia-50 dark:hover:bg-slate-700 transition-colors border-b border-slate-200 dark:border-slate-700/50 last:border-b-0"
                              >
                                  {completion}
                              </li>
                          ))}
                      </ul>
                  )}
              </div>
            )}
        </div>
        <div className="mt-4">
          <SavedPromptsManager
            storageKey="gemini_app_prompts"
            currentPrompt={prompt}
            onUsePrompt={setPrompt}
          />
        </div>
      </div>
      <button
        onClick={handleSubmit}
        disabled={isLoading || !prompt}
        className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading ? 'Generating...' : 'Generate App'}
      </button>
      {isLoading && <Spinner />}
      {error && <p className="text-red-500 dark:text-red-400">{error}</p>}
      {appCode && (
        <div>
          <div className="flex justify-end mb-2">
            <button onClick={handleDownload} className="px-4 py-1 bg-slate-600 text-white font-semibold text-sm rounded-lg hover:bg-slate-500 transition-colors">Download App.tsx</button>
          </div>
          <CodeBlock code={appCode} />
        </div>
      )}
    </ModuleContainer>
  );
};


// --- Website Creator ---
export const WebsiteCreator: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [htmlCode, setHtmlCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');

  const handleSubmit = async () => {
    if (!prompt) return;
    setIsLoading(true);
    setError(null);
    setHtmlCode('');
    try {
      const result = await generateWebsite(prompt);
      const cleanedResult = result.replace(/^```html\n|```$/g, '');
      setHtmlCode(cleanedResult);
      saveHistoryItem({ module: Module.Website, prompt, output: cleanedResult, type: 'code' });
      setActiveTab('preview');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!htmlCode) return;
    const blob = new Blob([htmlCode], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <ModuleContainer title="Website Creator">
      <p className="text-slate-600 dark:text-slate-400">Describe the website you want to build. AI will generate a complete, single-file HTML page with styles and scripts.</p>
      <div>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g., A portfolio website for a photographer with a gallery and a contact form..."
          className="w-full h-40 p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-fuchsia-500 focus:outline-none transition-shadow"
        />
      </div>
      <button
        onClick={handleSubmit}
        disabled={isLoading || !prompt}
        className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading ? 'Building...' : 'Generate Website'}
      </button>
      {isLoading && <Spinner />}
      {error && <p className="text-red-500 dark:text-red-400">{error}</p>}
      {htmlCode && (
        <div className="mt-4">
          <div className="flex items-center justify-between border-b border-slate-300 dark:border-slate-700 mb-2">
            <div className="flex space-x-1">
              <button onClick={() => setActiveTab('preview')} className={`px-4 py-2 rounded-t-md text-sm font-medium ${activeTab === 'preview' ? 'bg-slate-200 dark:bg-slate-800 text-fuchsia-600 dark:text-fuchsia-400' : 'text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800/50'}`}>Preview</button>
              <button onClick={() => setActiveTab('code')} className={`px-4 py-2 rounded-t-md text-sm font-medium ${activeTab === 'code' ? 'bg-slate-200 dark:bg-slate-800 text-fuchsia-600 dark:text-fuchsia-400' : 'text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800/50'}`}>Code</button>
            </div>
            <button onClick={handleDownload} className="px-4 py-1 bg-slate-600 text-white font-semibold text-sm rounded-lg hover:bg-slate-500 transition-colors">Download index.html</button>
          </div>
          <div className="bg-slate-200 dark:bg-slate-800 rounded-b-lg p-2">
            {activeTab === 'preview' ? (
              <iframe
                srcDoc={htmlCode}
                title="Website Preview"
                className="w-full h-[60vh] bg-white rounded-md"
                sandbox="allow-scripts"
              />
            ) : (
              <CodeBlock code={htmlCode} />
            )}
          </div>
        </div>
      )}
    </ModuleContainer>
  );
};


// --- Content Writer ---
export const ContentWriter: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!prompt) return;
    setIsLoading(true);
    setError(null);
    setContent('');
    try {
      const result = await generateContent(prompt);
      setContent(result);
      saveHistoryItem({ module: Module.Content, prompt, output: result, type: 'text' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ModuleContainer title="Content Writer">
        <p className="text-slate-600 dark:text-slate-400">Need a blog post, a summary, or a social media update? Describe your needs below.</p>
        <div>
          <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Write a short, engaging blog post about the benefits of remote work..."
              className="w-full h-40 p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-fuchsia-500 focus:outline-none transition-shadow"
          />
           <div className="mt-4">
            <SavedPromptsManager
              storageKey="gemini_content_prompts"
              currentPrompt={prompt}
              onUsePrompt={setPrompt}
            />
          </div>
        </div>
        <button
            onClick={handleSubmit}
            disabled={isLoading || !prompt}
            className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
        >
            {isLoading ? 'Writing...' : 'Generate Content'}
        </button>
        {isLoading && <Spinner />}
        {error && <p className="text-red-500 dark:text-red-400">{error}</p>}
        {content && (
            <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg prose dark:prose-invert max-w-none text-slate-800 dark:text-slate-100">
                <p>{content}</p>
            </div>
        )}
    </ModuleContainer>
  );
};


// --- Image Studio ---
type ImageMode = 'generate' | 'edit';

export const ImageStudio: React.FC = () => {
    const [mode, setMode] = useState<ImageMode>('generate');
    const [prompt, setPrompt] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
    const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    
    const [searchQuery, setSearchQuery] = useState('');
    const [suggestedPrompts, setSuggestedPrompts] = useState<string[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setOriginalImageUrl(URL.createObjectURL(file));
        }
    };
    
    const handleSearchPrompts = async () => {
        if (!searchQuery) return;
        setIsSearching(true);
        setSearchError(null);
        setSuggestedPrompts([]);
        try {
            const prompts = await generateImagePrompts(searchQuery);
            setSuggestedPrompts(prompts);
        } catch (e) {
            setSearchError(e instanceof Error ? e.message : 'Failed to get prompt ideas.');
        } finally {
            setIsSearching(false);
        }
    };

    const handleSubmit = async () => {
        if (!prompt) return;
        if (mode === 'edit' && !imageFile) {
            setError('Please upload an image to edit.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setGeneratedImageUrl(null);

        try {
            let imageBase64;
            if (mode === 'generate') {
                imageBase64 = await generateImage(prompt);
            } else if (imageFile) {
                const fileBase64 = await fileToBase64(imageFile);
                imageBase64 = await editImage(prompt, fileBase64, imageFile.type);
            }
            if (imageBase64) {
                 setGeneratedImageUrl(`data:image/png;base64,${imageBase64}`);
                 saveHistoryItem({ module: Module.Image, prompt, output: imageBase64, type: 'image' });
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <ModuleContainer title="Image Studio">
            <div className="flex space-x-2 bg-slate-200 dark:bg-slate-800 p-1 rounded-lg max-w-xs">
                <button onClick={() => setMode('generate')} className={`w-1/2 p-2 rounded-md transition-colors text-sm font-medium ${mode === 'generate' ? 'bg-fuchsia-600 text-white' : 'hover:bg-slate-300 dark:hover:bg-slate-700'}`}>Generate</button>
                <button onClick={() => setMode('edit')} className={`w-1/2 p-2 rounded-md transition-colors text-sm font-medium ${mode === 'edit' ? 'bg-fuchsia-600 text-white' : 'hover:bg-slate-300 dark:hover:bg-slate-700'}`}>Edit</button>
            </div>
            
            <div className="bg-slate-200 dark:bg-slate-800 p-4 rounded-lg">
                <label htmlFor="prompt-search" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                    Need inspiration? Find prompt ideas.
                </label>
                <div className="flex gap-2">
                    <input
                        id="prompt-search"
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="e.g., enchanted forest, cyberpunk car"
                        className="flex-grow p-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
                        onKeyDown={(e) => e.key === 'Enter' && handleSearchPrompts()}
                    />
                    <button
                        onClick={handleSearchPrompts}
                        disabled={isSearching || !searchQuery}
                        className="px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-500 disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors flex justify-center items-center"
                        style={{ minWidth: '120px' }}
                    >
                         {isSearching ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : 'Find Ideas'}
                    </button>
                </div>
                 {searchError && <p className="text-red-500 dark:text-red-400 mt-2 text-sm">{searchError}</p>}
                {suggestedPrompts.length > 0 && (
                    <div className="mt-4 space-y-2">
                        <h4 className="font-semibold text-slate-700 dark:text-slate-200">Suggestions:</h4>
                        {suggestedPrompts.map((p, i) => (
                            <button
                                key={i}
                                onClick={() => setPrompt(p)}
                                className="w-full text-left p-3 bg-slate-100 dark:bg-slate-700/50 hover:bg-slate-300/50 dark:hover:bg-slate-700 rounded-lg transition-colors text-sm"
                            >
                                {p}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {mode === 'edit' && (
                <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">Upload Image</label>
                    <input type="file" onChange={handleFileChange} accept="image/*" className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-fuchsia-600/20 file:text-fuchsia-400 dark:file:text-fuchsia-300 hover:file:bg-fuchsia-600/30"/>
                </div>
            )}
            
            <div>
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={mode === 'generate' ? "e.g., A futuristic city skyline at sunset, synthwave style" : "e.g., Add a small, friendly robot to the scene"}
                    className="w-full h-24 p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-fuchsia-500 focus:outline-none transition-shadow"
                />
                <div className="mt-4">
                    <SavedPromptsManager
                        storageKey="gemini_image_prompts"
                        currentPrompt={prompt}
                        onUsePrompt={setPrompt}
                    />
                </div>
            </div>
            
            <button
                onClick={handleSubmit}
                disabled={isLoading || !prompt || (mode === 'edit' && !imageFile)}
                className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
            >
                {isLoading ? 'Processing...' : (mode === 'generate' ? 'Generate Image' : 'Edit Image')}
            </button>

            {isLoading && <Spinner />}
            {error && <p className="text-red-500 dark:text-red-400">{error}</p>}
            
            <div className={`grid gap-4 ${mode === 'edit' && originalImageUrl ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                {mode === 'edit' && originalImageUrl && (
                    <div>
                        <h3 className="text-lg font-semibold mb-2 text-center text-slate-500 dark:text-slate-400">Original</h3>
                        <img src={originalImageUrl} alt="Original" className="w-full h-auto rounded-lg shadow-lg" />
                    </div>
                )}
                {generatedImageUrl && (
                    <div>
                        <h3 className="text-lg font-semibold mb-2 text-center text-slate-500 dark:text-slate-400">Result</h3>
                        <img src={generatedImageUrl} alt="Generated" className="w-full h-auto rounded-lg shadow-lg" />
                    </div>
                )}
            </div>
        </ModuleContainer>
    );
};

// --- Video Creator ---
const loadingMessages = [
  "Warming up the digital director's chair...",
  "Casting pixels for their big role...",
  "Rendering scene by scene...",
  "The final cut is being assembled...",
  "Polishing the lens for the premiere...",
];

export const VideoCreator: React.FC = () => {
    const [prompt, setPrompt] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);
    const [error, setError] = useState<string | null>(null);
    const [aspectRatio, setAspectRatio] = useState<'16:9' | '1:1' | '9:16'>('16:9');
    const [isPreviewLoading, setIsPreviewLoading] = useState(false);

    useEffect(() => {
      let interval: number;
      if (isLoading) {
        interval = window.setInterval(() => {
          setLoadingMessage(prev => {
            const currentIndex = loadingMessages.indexOf(prev);
            const nextIndex = (currentIndex + 1) % loadingMessages.length;
            return loadingMessages[nextIndex];
          });
        }, 3000);
      }
      return () => clearInterval(interval);
    }, [isLoading]);


    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setImageFile(e.target.files?.[0] || null);
    };

    const handleSubmit = async () => {
        if (!prompt) return;
        setIsLoading(true);
        setError(null);
        setVideoUrl(null);
        setLoadingMessage(loadingMessages[0]);

        try {
            let imageBase64: string | undefined;
            if (imageFile) {
                imageBase64 = await fileToBase64(imageFile);
            }
            const url = await generateVideo(prompt, imageBase64, imageFile?.type, aspectRatio);
            setVideoUrl(url);
            saveHistoryItem({ module: Module.Video, prompt, output: url, type: 'video' });
        } catch (e: any) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleLivePreview = async () => {
        if (!videoUrl) return;
        setIsPreviewLoading(true);
        setError(null);

        try {
            const response = await fetch(videoUrl);
            const videoBlob = await response.blob();
            
            const reader = new FileReader();
            reader.readAsDataURL(videoBlob);
            reader.onloadend = () => {
                const base64data = reader.result as string;
                const sanitizedPrompt = prompt
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#039;');

                const htmlContent = `
                    <!DOCTYPE html>
                    <html lang="en">
                    <head>
                        <meta charset="UTF-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>Live Video Preview</title>
                        <style>
                            body { 
                                margin: 0; 
                                display: flex; 
                                justify-content: center; 
                                align-items: center; 
                                min-height: 100vh; 
                                background-color: #1e293b; /* slate-800 */
                                color: white;
                                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                                overflow: hidden;
                            }
                            video { 
                                width: 100%;
                                height: 100%;
                                object-fit: contain;
                            }
                            .info { 
                                position: absolute; 
                                bottom: 2rem; 
                                left: 50%;
                                transform: translateX(-50%);
                                text-align: center;
                                background: rgba(0,0,0,0.6); 
                                padding: 0.75rem 1.5rem; 
                                border-radius: 10px;
                                backdrop-filter: blur(5px);
                                max-width: 80%;
                            }
                            .info h1 {
                                margin: 0 0 0.5rem 0;
                                font-size: 1.25rem;
                            }
                            .info p {
                                margin: 0;
                                font-style: italic;
                                color: #cbd5e1; /* slate-300 */
                            }
                        </style>
                    </head>
                    <body>
                        <video src="${base64data}" controls autoplay loop></video>
                        <div class="info">
                            <h1>Generated with AI Creative Suite</h1>
                            <p>Prompt: ${sanitizedPrompt}</p>
                        </div>
                    </body>
                    </html>
                `;
                const newWindow = window.open();
                if (newWindow) {
                    newWindow.document.write(htmlContent);
                    newWindow.document.close();
                } else {
                    alert('Please allow popups to see the live preview.');
                }
                setIsPreviewLoading(false);
            }
            reader.onerror = () => {
                setError("Could not read video data for preview.");
                setIsPreviewLoading(false);
            }
        } catch (e) {
            console.error("Failed to create live preview:", e);
            setError("Could not generate the live preview.");
            setIsPreviewLoading(false);
        }
    };


    return (
        <ModuleContainer title="Video Creator">
            <p className="text-slate-600 dark:text-slate-400">Describe the video you want to create. You can optionally provide a starting image. An active API key is required.</p>
            <div>
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="e.g., An astronaut riding a horse on the moon"
                    className="w-full h-24 p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-fuchsia-500 focus:outline-none transition-shadow"
                />
                <div className="mt-4">
                    <SavedPromptsManager
                        storageKey="gemini_video_prompts"
                        currentPrompt={prompt}
                        onUsePrompt={setPrompt}
                    />
                </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">Starting Image (Optional)</label>
              <input type="file" onChange={handleFileChange} accept="image/*" className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-fuchsia-600/20 file:text-fuchsia-400 dark:file:text-fuchsia-300 hover:file:bg-fuchsia-600/30"/>
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">Aspect Ratio</label>
                <div className="flex space-x-2 bg-slate-200 dark:bg-slate-800 p-1 rounded-lg">
                    <button onClick={() => setAspectRatio('16:9')} className={`w-1/3 p-2 rounded-md transition-colors text-sm font-medium ${aspectRatio === '16:9' ? 'bg-fuchsia-600 text-white' : 'hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'}`}>16:9 Landscape</button>
                    <button onClick={() => setAspectRatio('1:1')} className={`w-1/3 p-2 rounded-md transition-colors text-sm font-medium ${aspectRatio === '1:1' ? 'bg-fuchsia-600 text-white' : 'hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'}`}>1:1 Square</button>
                    <button onClick={() => setAspectRatio('9:16')} className={`w-1/3 p-2 rounded-md transition-colors text-sm font-medium ${aspectRatio === '9:16' ? 'bg-fuchsia-600 text-white' : 'hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'}`}>9:16 Portrait</button>
                </div>
            </div>
             <button
                onClick={handleSubmit}
                disabled={isLoading || !prompt}
                className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
            >
                {isLoading ? 'Generating Video...' : 'Generate Video'}
            </button>

            {isLoading && (
                <div className="text-center p-4 bg-slate-200 dark:bg-slate-800 rounded-lg">
                    <Spinner />
                    <p className="mt-2 text-fuchsia-600 dark:text-fuchsia-300 font-medium">{loadingMessage}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Video generation can take a few minutes. Please be patient.</p>
                </div>
            )}
            {error && <p className="text-red-500 dark:text-red-400">{error}</p>}
            
            {videoUrl && (
                <div>
                    <h3 className="text-lg font-semibold mb-2">Generated Video</h3>
                    <video src={videoUrl} controls className="w-full rounded-lg shadow-lg" />
                     <div className="mt-4">
                        <button
                            onClick={handleLivePreview}
                            disabled={isPreviewLoading}
                            className="w-full sm:w-auto px-6 py-2 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-500 disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                        >
                            {isPreviewLoading ? (
                                <>
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                    <span>Preparing...</span>
                                </>
                            ) : (
                            'Open Live Preview'
                            )}
                        </button>
                    </div>
                </div>
            )}
        </ModuleContainer>
    );
};

// --- Voice Assistant ---
export const VoiceAssistant: React.FC = () => {
    const [text, setText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [audioSource, setAudioSource] = useState<AudioBufferSourceNode | null>(null);

    const handleSubmit = async () => {
        if (!text) return;

        setIsLoading(true);
        setError(null);
        if (audioSource) {
            audioSource.stop();
        }

        try {
            const base64Audio = await generateSpeech(text);
            const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            const audioBytes = decode(base64Audio);
            const audioBuffer = await decodeAudioData(audioBytes, outputAudioContext, 24000, 1);
            
            const source = outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputAudioContext.destination);
            source.start();
            setAudioSource(source);
            saveHistoryItem({ module: Module.Voice, prompt: text, output: base64Audio, type: 'audio' });

        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <ModuleContainer title="Voice Assistant (TTS)">
            <p className="text-slate-600 dark:text-slate-400">Convert text into natural-sounding speech.</p>
            <div>
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Enter text to be converted to speech..."
                    className="w-full h-40 p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-fuchsia-500 focus:outline-none transition-shadow"
                />
                <div className="mt-4">
                    <SavedPromptsManager
                        storageKey="gemini_voice_prompts"
                        currentPrompt={text}
                        onUsePrompt={setText}
                    />
                </div>
            </div>
            <button
                onClick={handleSubmit}
                disabled={isLoading || !text}
                className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
            >
                {isLoading ? 'Synthesizing...' : 'Generate Audio'}
            </button>
            {isLoading && <Spinner />}
            {error && <p className="text-red-500 dark:text-red-400">{error}</p>}
        </ModuleContainer>
    );
};


// --- File Converter ---
const fileFormats = ['JSON', 'CSV', 'XML', 'YAML', 'Markdown', 'HTML', 'Plain Text'];
const formatExtensions: { [key: string]: string } = {
  json: 'JSON', csv: 'CSV', xml: 'XML', yml: 'YAML', yaml: 'YAML',
  md: 'Markdown', html: 'HTML', htm: 'HTML', txt: 'Plain Text'
};

export const FileConverter: React.FC = () => {
    const [inputFile, setInputFile] = useState<File | null>(null);
    const [fromFormat, setFromFormat] = useState<string>(fileFormats[0]);
    const [toFormat, setToFormat] = useState<string>(fileFormats[1]);
    const [outputContent, setOutputContent] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setInputFile(file);
            const extension = file.name.split('.').pop()?.toLowerCase();
            if (extension && formatExtensions[extension]) {
                setFromFormat(formatExtensions[extension]);
            }
        }
    };

    const handleSubmit = () => {
        if (!inputFile) {
            setError('Please select a file to convert.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setOutputContent('');

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const content = event.target?.result as string;
                const converted = await convertFileContent(content, fromFormat, toFormat);
                setOutputContent(converted);
                const prompt = `Convert ${inputFile.name} from ${fromFormat} to ${toFormat}`;
                saveHistoryItem({ module: Module.FileConverter, prompt, output: converted, type: 'file' });
            } catch (e) {
                setError(e instanceof Error ? e.message : 'An unknown error occurred.');
            } finally {
                setIsLoading(false);
            }
        };
        reader.onerror = () => {
            setError('Failed to read the input file.');
            setIsLoading(false);
        };
        reader.readAsText(inputFile);
    };
    
    const handleDownload = () => {
        if (!outputContent) return;
        const blob = new Blob([outputContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const extension = Object.entries(formatExtensions).find(([_,val]) => val === toFormat)?.[0] || 'txt';
        a.download = `converted.${extension}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <ModuleContainer title="File Converter">
            <p className="text-slate-600 dark:text-slate-400">Leverage AI to convert file contents from one format to another.</p>
            <div className="bg-slate-200 dark:bg-slate-800 p-4 rounded-lg space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">1. Upload File</label>
                    <input type="file" onChange={handleFileChange} className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-fuchsia-600/20 file:text-fuchsia-400 dark:file:text-fuchsia-300 hover:file:bg-fuchsia-600/30" />
                </div>
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                        <label htmlFor="from-format" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">2. From Format</label>
                        <select id="from-format" value={fromFormat} onChange={e => setFromFormat(e.target.value)} className="w-full p-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-fuchsia-500 focus:outline-none">
                            {fileFormats.map(f => <option key={`from-${f}`} value={f}>{f}</option>)}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label htmlFor="to-format" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">3. To Format</label>
                        <select id="to-format" value={toFormat} onChange={e => setToFormat(e.target.value)} className="w-full p-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-fuchsia-500 focus:outline-none">
                             {fileFormats.map(f => <option key={`to-${f}`} value={f}>{f}</option>)}
                        </select>
                    </div>
                </div>
            </div>
            <button
                onClick={handleSubmit}
                disabled={isLoading || !inputFile}
                className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
            >
                {isLoading ? 'Converting...' : 'Convert File'}
            </button>
             {isLoading && <Spinner />}
            {error && <p className="text-red-500 dark:text-red-400">{error}</p>}
            {outputContent && (
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-semibold">Conversion Result</h3>
                        <button onClick={handleDownload} className="px-4 py-1 bg-slate-600 text-white font-semibold text-sm rounded-lg hover:bg-slate-500 transition-colors">Download</button>
                    </div>
                    <textarea
                        readOnly
                        value={outputContent}
                        className="w-full h-60 p-3 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none font-mono text-sm"
                    />
                </div>
            )}
        </ModuleContainer>
    );
};


// --- API Key Manager ---
export const ApiKeyManager: React.FC = () => {
    const [keys, setKeys] = useState<StoredApiKey[]>([]);
    const [activeKey, setActiveKey] = useState<string>('');
    const [newKeyName, setNewKeyName] = useState('');
    const [newKeyValue, setNewKeyValue] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const storedKeys = JSON.parse(localStorage.getItem('gemini_api_keys') || '[]');
        const storedActiveKey = localStorage.getItem('gemini_active_api_key') || '';
        setKeys(storedKeys);
        setActiveKey(storedActiveKey);
    }, []);

    const saveKeys = (newKeys: StoredApiKey[], newActiveKey: string) => {
        localStorage.setItem('gemini_api_keys', JSON.stringify(newKeys));
        localStorage.setItem('gemini_active_api_key', newActiveKey);
        setKeys(newKeys);
        setActiveKey(newActiveKey);
    };

    const handleAddKey = () => {
        if (!newKeyName.trim() || !newKeyValue.trim()) {
            setError('Both key name and value are required.');
            return;
        }
        if (keys.some(k => k.key === newKeyValue)) {
            setError('This API key has already been added.');
            return;
        }
        const newKeys = [...keys, { name: newKeyName, key: newKeyValue }];
        // If it's the first key, make it active
        const newActiveKey = activeKey ? activeKey : newKeyValue;
        saveKeys(newKeys, newActiveKey);
        setNewKeyName('');
        setNewKeyValue('');
        setError(null);
    };

    const handleDeleteKey = (keyToDelete: string) => {
        const newKeys = keys.filter(k => k.key !== keyToDelete);
        const newActiveKey = keyToDelete === activeKey ? (newKeys[0]?.key || '') : activeKey;
        saveKeys(newKeys, newActiveKey);
    };

    const handleSetActiveKey = (keyToActivate: string) => {
        saveKeys(keys, keyToActivate);
    };

    const maskKey = (key: string) => `${key.substring(0, 4)}...${key.substring(key.length - 4)}`;

    return (
        <ModuleContainer title="API Keys">
            <div className="bg-slate-200 dark:bg-slate-800 p-6 rounded-lg">
                <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200">Add New API Key</h2>
                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                    <input
                        type="text"
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                        placeholder="Key Name (e.g., 'My Project')"
                        className="flex-grow p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
                    />
                    <input
                        type="password"
                        value={newKeyValue}
                        onChange={(e) => setNewKeyValue(e.target.value)}
                        placeholder="AIzaSy... API Key"
                        className="flex-grow p-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
                    />
                </div>
                <button
                    onClick={handleAddKey}
                    className="w-full sm:w-auto px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 transition-colors"
                >
                    Save Key
                </button>
                {error && <p className="text-red-500 dark:text-red-400 mt-2">{error}</p>}
            </div>

            <div className="bg-slate-200 dark:bg-slate-800 p-6 rounded-lg">
                <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200">Managed Keys</h2>
                {keys.length === 0 ? (
                    <p className="text-slate-500 dark:text-slate-400">You haven't added any API keys yet.</p>
                ) : (
                    <ul className="space-y-3">
                        {keys.map((key) => (
                            <li key={key.key} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 bg-slate-100 dark:bg-slate-700/50 rounded-lg">
                                <div>
                                    <span className="font-bold text-slate-800 dark:text-slate-200">{key.name}</span>
                                    <span className="ml-2 text-sm text-slate-500 dark:text-slate-400 font-mono">{maskKey(key.key)}</span>
                                    {key.key === activeKey && (
                                        <span className="ml-3 text-xs font-bold text-fuchsia-600 dark:text-fuchsia-400 bg-fuchsia-500/10 px-2 py-1 rounded-full">ACTIVE</span>
                                    )}
                                </div>
                                <div className="flex space-x-2 mt-2 sm:mt-0">
                                    <button
                                        onClick={() => handleSetActiveKey(key.key)}
                                        disabled={key.key === activeKey}
                                        className="text-sm px-3 py-1 bg-slate-300 hover:bg-slate-400 dark:bg-slate-600 dark:hover:bg-slate-500 rounded-md disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Set Active
                                    </button>
                                    <button
                                        onClick={() => handleDeleteKey(key.key)}
                                        className="text-sm px-3 py-1 bg-red-600/50 hover:bg-red-600/80 rounded-md text-white transition-colors"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </ModuleContainer>
    );
};
