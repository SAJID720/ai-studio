
import React, { useState, useEffect } from 'react';
import { HistoryItem } from '../types';
import { deleteHistoryItem, clearHistory } from '../utils';
import { CodeBlock, Tooltip } from './ui';

const formatTimestamp = (isoString: string): string => {
    const date = new Date(isoString);
    return date.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
};

const CopyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 8.25V6a2.25 2.25 0 0 0-2.25-2.25H6A2.25 2.25 0 0 0 3.75 6v8.25A2.25 2.25 0 0 0 6 16.5h2.25m8.25-8.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-7.5A2.25 2.25 0 0 1 8.25 18v-1.5m8.25-8.25h-6a2.25 2.25 0 0 0-2.25 2.25v6" /></svg>;
const DeleteIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>;

const HistoryItemCard: React.FC<{ item: HistoryItem; onDelete: (id: string) => void; }> = ({ item, onDelete }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isContentCopied, setIsContentCopied] = useState(false);
    const [isPromptCopied, setIsPromptCopied] = useState(false);
    
    const handleCopyContent = () => {
        let contentToCopy = item.output;
        if (item.type === 'image') contentToCopy = `data:image/png;base64,${item.output}`;
        if (item.type === 'audio') contentToCopy = `data:audio/wav;base64,${item.output}`;
        
        navigator.clipboard.writeText(contentToCopy);
        setIsContentCopied(true);
        setTimeout(() => setIsContentCopied(false), 2000);
    };

    const handleCopyPrompt = () => {
        navigator.clipboard.writeText(item.prompt);
        setIsPromptCopied(true);
        setTimeout(() => setIsPromptCopied(false), 2000);
    };

    const renderPreview = () => {
        switch (item.type) {
            case 'image':
                return <img src={`data:image/png;base64,${item.output}`} alt={item.prompt} className="max-h-40 w-auto rounded-md object-contain my-2" />;
            case 'video':
                return <video src={item.output} controls className="max-h-40 w-full rounded-md my-2" />;
            case 'audio':
                 return <audio controls src={`data:audio/wav;base64,${item.output}`} className="w-full my-2" />;
            case 'code':
                return <pre className="p-2 bg-slate-100 dark:bg-slate-900/50 rounded-md text-xs overflow-x-auto max-h-40 my-2"><code>{item.output.substring(0, 300)}{item.output.length > 300 ? '...' : ''}</code></pre>;
            case 'text':
            case 'file':
                return <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-3 my-2">{item.output}</p>;
            default:
                return null;
        }
    };
    
    const renderFullContent = () => {
         switch (item.type) {
            case 'code':
                return <div className="mt-2"><CodeBlock code={item.output} /></div>;
            case 'text':
            case 'file':
                 return <div className="mt-2 p-4 bg-slate-100 dark:bg-slate-900/50 rounded-lg whitespace-pre-wrap text-sm">{item.output}</div>
             default:
                 return null; // Image/video/audio preview is already the full content
         }
    };

    return (
        <div className="bg-slate-200 dark:bg-slate-700/50 rounded-lg p-3 space-y-1">
            <div className="flex justify-between items-start">
                <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{item.module}</span>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{formatTimestamp(item.timestamp)}</p>
                </div>
                 <div className="flex space-x-2 flex-shrink-0">
                    <Tooltip content={isPromptCopied ? "Copied!" : "Copy Prompt"} position="top">
                      <button onClick={handleCopyPrompt} className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-full transition-colors">
                        {isPromptCopied ? <span className="text-xs text-fuchsia-500">Copied!</span> : <CopyIcon />}
                      </button>
                    </Tooltip>
                    <Tooltip content={isContentCopied ? "Copied!" : "Copy Output"} position="top">
                      <button onClick={handleCopyContent} className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-full transition-colors">
                        {isContentCopied ? <span className="text-xs text-fuchsia-500">Copied!</span> : <CopyIcon />}
                      </button>
                    </Tooltip>
                    <Tooltip content="Delete Item" position="top">
                      <button onClick={() => onDelete(item.id)} className="p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-full transition-colors"><DeleteIcon/></button>
                    </Tooltip>
                </div>
            </div>
            <p className="text-sm font-medium italic text-slate-700 dark:text-slate-300 line-clamp-2">"{item.prompt}"</p>
            {renderPreview()}
            {(item.type === 'code' || item.type === 'text' || item.type === 'file') && item.output.length > 300 && (
                 <button onClick={() => setIsExpanded(!isExpanded)} className="text-sm text-fuchsia-500 hover:underline">
                    {isExpanded ? 'Show Less' : 'Show More'}
                 </button>
            )}
            {isExpanded && renderFullContent()}
        </div>
    );
};


export const HistoryPanelContent: React.FC<{ history: HistoryItem[]; }> = ({ history }) => {
    
    const handleClear = () => {
        if (window.confirm('Are you sure you want to clear all history? This cannot be undone.')) {
            clearHistory();
        }
    };

    const handleDelete = (id: string) => {
        deleteHistoryItem(id);
    };

    if (history.length === 0) {
        return <div className="p-4"><p className="text-center text-slate-500 dark:text-slate-400 mt-8">Your generation history will appear here.</p></div>;
    }

    return (
        <div className="p-4 space-y-4">
            <div className="flex justify-end">
                <button onClick={handleClear} className="px-3 py-1 bg-red-600/50 text-white text-sm rounded-md hover:bg-red-600/80 transition-colors">
                    Clear All History
                </button>
            </div>
            <div className="space-y-3">
                {history.map(item => (
                    <HistoryItemCard key={item.id} item={item} onDelete={handleDelete} />
                ))}
            </div>
        </div>
    );
};
