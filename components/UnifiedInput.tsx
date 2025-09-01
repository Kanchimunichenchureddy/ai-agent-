
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { UploadIcon } from './icons/UploadIcon';
import { MicIcon } from './icons/MicIcon';
import { SearchIcon } from './icons/SearchIcon';

interface UnifiedInputProps {
    onSubmit: (input: string) => void;
    onFileUpload: (file: File) => void;
    isLoading: boolean;
}

const UnifiedInput: React.FC<UnifiedInputProps> = ({ onSubmit, onFileUpload, isLoading }) => {
    const [input, setInput] = useState('');
    const [isListening, setIsListening] = useState<boolean>(false);
    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.warn("Speech recognition not supported in this browser.");
            return;
        }
        
        recognitionRef.current = new SpeechRecognition();
        const recognition = recognitionRef.current;
        recognition.continuous = false;
        recognition.lang = 'en-US';
        recognition.interimResults = false;

        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript); // Set as input text
            onSubmit(transcript); // Immediately submit
        };
        recognition.onerror = (event: any) => {
            console.error("Speech recognition error", event.error);
            setIsListening(false);
        };
        recognition.onend = () => {
            setIsListening(false);
        };
    }, [onSubmit]);

    const toggleListening = useCallback(() => {
        if (isListening) {
            recognitionRef.current?.stop();
        } else {
            recognitionRef.current?.start();
        }
        setIsListening(!isListening);
    }, [isListening]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            onFileUpload(file);
        }
    };
    
    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if(input.trim()){
            onSubmit(input);
            setInput('');
        }
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e as any);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex items-center bg-gray-800 rounded-lg p-2 border border-gray-700 focus-within:ring-2 focus-within:ring-blue-500 w-full">
            <label htmlFor="file-upload-unified" className="p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 transition-colors cursor-pointer">
                <UploadIcon className="w-6 h-6" />
            </label>
            <input id="file-upload-unified" type="file" className="hidden" accept=".txt,.csv,.md,.json" onChange={handleFileChange} disabled={isLoading}/>
            
            <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1 bg-transparent p-2 text-white placeholder-gray-400 focus:outline-none resize-none max-h-40"
                placeholder="Ask anything, paste data for a chart, or upload a file..."
                rows={1}
                disabled={isLoading}
                aria-label="Chat input"
            />
            
            <button
                type="button"
                onClick={toggleListening}
                disabled={isLoading}
                className={`p-2 rounded-md transition-colors ${isListening ? 'text-red-500' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}
                aria-label={isListening ? "Stop listening" : "Start listening"}
            >
                <MicIcon className="w-6 h-6" />
            </button>
            
            <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="bg-blue-600 text-white p-2 ml-2 rounded-md hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors"
                aria-label="Send message"
            >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                </svg>
            </button>
        </form>
    );
};

export default UnifiedInput;
