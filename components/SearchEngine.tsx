
import React, { useState, useRef, useEffect } from 'react';
import { streamSearchAndChat } from '../services/geminiService';
import { ChatMessage, MessageAuthor } from '../types';
import { BotIcon } from './icons/BotIcon';
import { UserIcon } from './icons/UserIcon';
import { SearchIcon } from './icons/SearchIcon';

const SearchEngine: React.FC = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: ChatMessage = { author: MessageAuthor.USER, text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        const botMessage: ChatMessage = { author: MessageAuthor.BOT, text: '', sources: [] };
        setMessages(prev => [...prev, botMessage]);
        
        try {
            const stream = streamSearchAndChat(input);
            let currentText = '';
            for await (const chunk of stream) {
                currentText += chunk.text;
                setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage.author === MessageAuthor.BOT) {
                        lastMessage.text = currentText;
                        lastMessage.sources = chunk.sources;
                    }
                    return newMessages;
                });
            }
        } catch (error) {
            console.error("Error streaming search results:", error);
            setMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                if (lastMessage.author === MessageAuthor.BOT) {
                    lastMessage.text = "Sorry, I couldn't fetch the search results. Please try again.";
                }
                return newMessages;
            });
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="flex flex-col h-full max-w-4xl mx-auto">
            <div className="flex-1 overflow-y-auto pr-4 -mr-4 space-y-6">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex items-start gap-4 ${msg.author === MessageAuthor.USER ? 'justify-end' : ''}`}>
                         {msg.author === MessageAuthor.BOT && <BotIcon className="w-8 h-8 flex-shrink-0 text-blue-400 mt-1" />}
                         <div className={`p-4 rounded-xl max-w-lg ${msg.author === MessageAuthor.USER ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-700/50 text-gray-200 rounded-bl-none'}`}>
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                            {msg.sources && msg.sources.length > 0 && (
                                <div className="mt-4 border-t border-gray-600 pt-3">
                                    <h4 className="font-semibold text-sm text-gray-300 mb-2">Sources:</h4>
                                    <ul className="space-y-1">
                                        {msg.sources.map((source, i) => (
                                            <li key={i} className="text-xs">
                                                <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline break-all">
                                                    {i+1}. {source.title || source.uri}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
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
                        placeholder="Ask anything to search the web..."
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        className="bg-blue-600 text-white p-2 rounded-md hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors"
                    >
                        <SearchIcon className="w-6 h-6" />
                    </button>
                </div>
            </form>
        </div>
    );
};

export default SearchEngine;
