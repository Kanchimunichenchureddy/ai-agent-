
import React, { useState, useRef, useEffect } from 'react';
import { streamFileChat } from '../services/geminiService';
import { ChatMessage, MessageAuthor } from '../types';
import { BotIcon } from './icons/BotIcon';
import { UserIcon } from './icons/UserIcon';
import { UploadIcon } from './icons/UploadIcon';

const FileQA: React.FC = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [fileContent, setFileContent] = useState<string | null>(null);
    const [fileName, setFileName] = useState<string>('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const content = e.target?.result as string;
                setFileContent(content);
                setFileName(file.name);
                setMessages([{ author: MessageAuthor.BOT, text: `File "${file.name}" loaded. You can now ask questions about it.` }]);
            };
            reader.onerror = () => {
                setMessages([{ author: MessageAuthor.BOT, text: `Error reading file "${file.name}".` }]);
            };
            reader.readAsText(file);
        }
    };
    
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!input.trim() || isLoading || !fileContent) return;

        const userMessage: ChatMessage = { author: MessageAuthor.USER, text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        const botMessage: ChatMessage = { author: MessageAuthor.BOT, text: '' };
        setMessages(prev => [...prev, botMessage]);
        
        try {
            const stream = streamFileChat(input, fileContent);
            let currentText = '';
            for await (const chunk of stream) {
                currentText += chunk;
                setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage.author === MessageAuthor.BOT) {
                        lastMessage.text = currentText;
                    }
                    return newMessages;
                });
            }
        } catch (error) {
            console.error("Error streaming file Q&A:", error);
             setMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                if (lastMessage.author === MessageAuthor.BOT) {
                    lastMessage.text = "Sorry, I couldn't process your question based on the file. Please try again.";
                }
                return newMessages;
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full max-w-4xl mx-auto">
            {!fileContent ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-gray-800/50 rounded-lg">
                    <UploadIcon className="w-16 h-16 text-gray-500 mb-4" />
                    <h2 className="text-2xl font-semibold text-white">Upload a File to Start</h2>
                    <p className="text-gray-400 mt-2 mb-6 max-w-md">Upload a .txt, .md, .csv or other plain text file to begin asking questions about its content.</p>
                    <label htmlFor="file-upload-main" className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                        Select File
                    </label>
                    <input id="file-upload-main" type="file" className="hidden" accept=".txt,.csv,.md,.json" onChange={handleFileChange} />
                </div>
            ) : (
                <>
                    <div className="flex-1 overflow-y-auto pr-4 -mr-4 space-y-6">
                        {messages.map((msg, index) => (
                             <div key={index} className={`flex items-start gap-4 ${msg.author === MessageAuthor.USER ? 'justify-end' : ''}`}>
                                 {msg.author === MessageAuthor.BOT && <BotIcon className="w-8 h-8 flex-shrink-0 text-blue-400 mt-1" />}
                                 <div className={`p-4 rounded-xl max-w-lg ${msg.author === MessageAuthor.USER ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-700/50 text-gray-200 rounded-bl-none'}`}>
                                    <p className="whitespace-pre-wrap">{msg.text}</p>
                                 </div>
                                 {msg.author === MessageAuthor.USER && <UserIcon className="w-8 h-8 flex-shrink-0 text-gray-300 mt-1" />}
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>

                    <form onSubmit={handleSubmit} className="mt-6">
                        <div className="flex items-center bg-gray-800 rounded-lg p-2 border border-gray-700 focus-within:ring-2 focus-within:ring-blue-500">
                             <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                className="flex-1 bg-transparent p-2 text-white placeholder-gray-400 focus:outline-none"
                                placeholder={`Ask a question about ${fileName}...`}
                                disabled={isLoading}
                            />
                            <button
                                type="submit"
                                disabled={isLoading || !input.trim()}
                                className="bg-blue-600 text-white font-semibold py-2 px-5 rounded-md hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors"
                            >
                                Send
                            </button>
                        </div>
                    </form>
                </>
            )}
        </div>
    );
};

export default FileQA;
