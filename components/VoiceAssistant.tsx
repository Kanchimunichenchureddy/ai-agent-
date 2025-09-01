
import React, { useState, useRef, useEffect } from 'react';
import { streamChat } from '../services/geminiService';
import { ChatMessage, MessageAuthor } from '../types';
import { BotIcon } from './icons/BotIcon';
import { UserIcon } from './icons/UserIcon';
import { MicIcon } from './icons/MicIcon';

const VoiceAssistant: React.FC = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isListening, setIsListening] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const recognitionRef = useRef<any>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        // FIX: Cast window to any to access non-standard SpeechRecognition properties.
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            const recognition = recognitionRef.current;
            recognition.continuous = false;
            recognition.lang = 'en-US';
            recognition.interimResults = false;

            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                handleVoiceInput(transcript);
            };

            recognition.onerror = (event: any) => {
                console.error("Speech recognition error", event.error);
                setIsListening(false);
            };
            
            recognition.onend = () => {
                setIsListening(false);
            };
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
        } else {
            recognitionRef.current?.start();
            setIsListening(true);
        }
    };

    const handleVoiceInput = async (prompt: string) => {
        if (!prompt.trim() || isLoading) return;

        const userMessage: ChatMessage = { author: MessageAuthor.USER, text: prompt };
        setMessages(prev => [...prev, userMessage]);
        setIsLoading(true);

        const botMessage: ChatMessage = { author: MessageAuthor.BOT, text: '' };
        setMessages(prev => [...prev, botMessage]);
        
        try {
            const stream = streamChat(prompt);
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
            console.error("Error streaming chat response:", error);
            setMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                if (lastMessage.author === MessageAuthor.BOT) {
                    lastMessage.text = "Sorry, I encountered an error. Please try again.";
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
                {messages.length === 0 && (
                    <div className="text-center text-gray-500 mt-10">
                        Click the microphone to start talking.
                    </div>
                )}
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

            <div className="mt-6 flex justify-center">
                <button
                    onClick={toggleListening}
                    disabled={isLoading}
                    className={`relative w-20 h-20 rounded-full transition-all duration-300 flex items-center justify-center focus:outline-none focus:ring-4 focus:ring-blue-500/50 ${
                        isListening ? 'bg-red-500' : 'bg-blue-600 hover:bg-blue-700'
                    } disabled:bg-gray-500 disabled:cursor-not-allowed`}
                >
                    <MicIcon className="w-8 h-8 text-white" />
                    {isListening && (
                         <span className="absolute h-full w-full rounded-full bg-red-500 animate-ping opacity-75"></span>
                    )}
                </button>
            </div>
             <p className="text-center text-sm text-gray-400 mt-4">
                {isListening ? "Listening..." : (isLoading ? "Thinking..." : "Tap to speak")}
            </p>
        </div>
    );
};

export default VoiceAssistant;
