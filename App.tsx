import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChatMessage, MessageAuthor, Intent, ChartData } from './types';
import { 
    routeUserIntent, 
    streamSearchAndChat, 
    streamFileChat, 
    streamChat, 
    generateChartData 
} from './services/geminiService';
import UnifiedInput from './components/UnifiedInput';
import ChartView from './components/ChartView';
import { BotIcon } from './components/icons/BotIcon';
import { UserIcon } from './components/icons/UserIcon';

// Simple XMarkIcon for the close button
const XMarkIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);


const App: React.FC = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [fileContext, setFileContext] = useState<{ name: string; content: string } | null>(null);
    const [isChatVisible, setIsChatVisible] = useState<boolean>(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleFileUpload = (file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target?.result as string;
            setFileContext({ name: file.name, content });
            setMessages(prev => [...prev, {
                author: MessageAuthor.BOT,
                text: `File "${file.name}" is loaded. You can now ask questions about it.`
            }]);
            setIsChatVisible(true);
        };
        reader.readAsText(file);
    };

    const addMessage = (message: Omit<ChatMessage, 'sources' | 'chartData'>) => {
        setMessages(prev => [...prev, { ...message, text: message.text.trim() }]);
    };
    
    const updateLastBotMessageChunk = (chunk: { text: string; sources?: { title: string; uri: string }[] }) => {
        setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            if (lastMessage && lastMessage.author === MessageAuthor.BOT) {
                lastMessage.text += chunk.text;
                if (chunk.sources && chunk.sources.length > 0) {
                    // Deduplicate sources based on URI
                    const existingUris = new Set(lastMessage.sources?.map(s => s.uri));
                    const newSources = chunk.sources.filter(s => !existingUris.has(s.uri));
                    lastMessage.sources = [...(lastMessage.sources || []), ...newSources];
                }
            }
            return newMessages;
        });
    };

    const replaceLastBotMessage = (message: { text: string; chartData?: ChartData }) => {
         setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            if (lastMessage && lastMessage.author === MessageAuthor.BOT) {
                lastMessage.text = message.text;
                lastMessage.chartData = message.chartData;
            }
            return newMessages;
        });
    }

    const processStream = async (stream: AsyncGenerator<{ text: string; sources?: any[] } | string>) => {
        for await (const chunk of stream) {
            if (typeof chunk === 'string') {
                updateLastBotMessageChunk({ text: chunk });
            } else {
                updateLastBotMessageChunk(chunk);
            }
        }
    };

    const handleSubmit = useCallback(async (input: string) => {
        if (!input.trim() || isLoading) return;
        
        setIsChatVisible(true);
        setIsLoading(true);
        addMessage({ author: MessageAuthor.USER, text: input });
        
        // Add a placeholder for the bot's response
        setMessages(prev => [...prev, { author: MessageAuthor.BOT, text: '' }]);

        try {
            const intent = await routeUserIntent(input, !!fileContext);

            switch (intent) {
                case Intent.Search:
                    await processStream(streamSearchAndChat(input));
                    break;
                case Intent.FileQA:
                    if (fileContext) {
                        await processStream(streamFileChat(input, fileContext.content));
                    } else {
                         replaceLastBotMessage({ text: "Please upload a file first to ask questions about it." });
                    }
                    break;
                case Intent.Chart:
                    try {
                        const chartData = await generateChartData(input);
                        replaceLastBotMessage({ 
                            text: "Here is the chart you requested. You can ask follow-up questions about the data.",
                            chartData 
                        });
                    } catch (chartError: any) {
                        replaceLastBotMessage({ text: `Sorry, I couldn't create a chart. ${chartError.message}` });
                    }
                    break;
                case Intent.Chat:
                default:
                    await processStream(streamChat(input));
                    break;
            }
        } catch (error: any) {
            console.error("An error occurred:", error);
            replaceLastBotMessage({ text: `An error occurred: ${error.message}`});
        } finally {
            setIsLoading(false);
        }
    }, [isLoading, fileContext]);

    const renderMessageContent = (msg: ChatMessage) => {
        return (
            <>
                {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}
                {msg.chartData && (
                    <div className="mt-4 bg-gray-900 p-2 rounded-lg">
                        <ChartView chartData={msg.chartData} onElementClick={handleSubmit} />
                        {msg.chartData.type === 'bar' && (
                            <p className="text-xs text-center text-gray-400 mt-2">
                                Click on a bar to get more details.
                            </p>
                        )}
                    </div>
                )}
                {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 border-t border-gray-600 pt-3">
                        <h4 className="font-semibold text-sm text-gray-300 mb-2">Sources:</h4>
                        <ul className="space-y-1">
                            {msg.sources.map((source, i) => (
                                <li key={i} className="text-xs">
                                    <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline break-all">
                                        {i + 1}. {source.title || source.uri}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </>
        );
    };

    return (
        <div className="flex flex-col h-screen w-full bg-gray-900 text-gray-100 font-sans overflow-hidden">
            <div className="flex-1" /> {/* This spacer pushes the chat UI to the bottom */}
            
            <div className="w-full max-w-4xl mx-auto">
                {/* Collapsible Section */}
                <div
                    className={`transition-all duration-500 ease-in-out overflow-hidden ${
                        isChatVisible ? 'max-h-[calc(100vh-8rem)]' : 'max-h-0'
                    }`}
                >
                    <div className="flex flex-col h-[calc(100vh-8rem)] bg-gray-800/60 backdrop-blur-md rounded-t-lg">
                         <header className="px-8 py-4 border-b border-gray-700/50 flex justify-between items-center">
                            <div>
                                <h1 className="text-2xl font-bold tracking-wider text-white">AI App Builder</h1>
                                <p className="text-gray-400 text-sm">Unified AI Agent</p>
                            </div>
                            <button
                                onClick={() => setIsChatVisible(false)}
                                className="p-2 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
                                aria-label="Close chat panel"
                            >
                                <XMarkIcon className="w-6 h-6" />
                            </button>
                        </header>
                         <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="space-y-6">
                                {messages.map((msg, index) => (
                                    <div key={index} className={`flex items-start gap-4 ${msg.author === MessageAuthor.USER ? 'justify-end' : ''}`}>
                                        {msg.author === MessageAuthor.BOT && <BotIcon className="w-8 h-8 flex-shrink-0 text-blue-400 mt-1" />}
                                        <div className={`p-4 rounded-xl max-w-2xl ${msg.author === MessageAuthor.USER ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-700/50 text-gray-200 rounded-bl-none'}`}>
                                            {renderMessageContent(msg)}
                                        </div>
                                        {msg.author === MessageAuthor.USER && <UserIcon className="w-8 h-8 flex-shrink-0 text-gray-300 mt-1" />}
                                    </div>
                                ))}
                                {isLoading && messages[messages.length - 1]?.author === MessageAuthor.BOT && messages[messages.length - 1]?.text === '' && (
                                    <div className="flex items-start gap-4">
                                        <BotIcon className="w-8 h-8 flex-shrink-0 text-blue-400 mt-1" />
                                        <div className="p-4 rounded-xl max-w-lg bg-gray-700/50 text-gray-200 rounded-bl-none">
                                            <div className="flex items-center space-x-2">
                                                <span className="h-2 w-2 bg-blue-400 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                                                <span className="h-2 w-2 bg-blue-400 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                                                <span className="h-2 w-2 bg-blue-400 rounded-full animate-pulse"></span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>
                        </main>
                    </div>
                </div>

                {/* Always Visible Chat Bar */}
                <footer 
                    className="p-4 sm:p-6 lg:p-8 pt-4 bg-gray-900/80 backdrop-blur-md border-t border-gray-700/50"
                    onClick={() => !isChatVisible && setIsChatVisible(true)}
                    style={{ cursor: isChatVisible ? 'default' : 'pointer' }}
                    >
                    <UnifiedInput onSubmit={handleSubmit} onFileUpload={handleFileUpload} isLoading={isLoading} />
                </footer>
            </div>
        </div>
    );
};

export default App;
