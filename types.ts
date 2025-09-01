
export enum MessageAuthor {
    USER = 'user',
    BOT = 'bot',
}

// FIX: Add Tab enum for Layout component navigation
export enum Tab {
    Chart = 'Chart',
    Search = 'Search',
    FileQA = 'File Q&A',
    Voice = 'Voice Assistant',
}

export enum Intent {
    Search = 'SEARCH',
    Chart = 'CHART',
    FileQA = 'FILE_QA',
    Chat = 'CHAT',
}

export interface ChartData {
    type: 'bar' | 'line' | 'pie';
    data: any[];
    dataKey: string;
    nameKey: string;
    pieDataKey?: string;
    suggestedQuestion?: string;
}

export interface ChatMessage {
    author: MessageAuthor;
    text: string;
    sources?: { title: string; uri: string }[];
    chartData?: ChartData;
}