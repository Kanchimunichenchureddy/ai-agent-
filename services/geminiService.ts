
import { GoogleGenAI, Type } from "@google/genai";
import { Intent } from "../types";

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function routeUserIntent(prompt: string, hasFileContext: boolean): Promise<Intent> {
    const systemInstruction = `You are an AI router for a multi-functional application. Your task is to determine the user's intent based on their prompt. The available tools are:
- 'SEARCH': Use this for queries about recent events, facts, or general web searches. Examples: "who won the last world cup?", "what is the capital of Mongolia?".
- 'CHART': Use this when the user explicitly asks to create a visualization, chart, or graph from data they provide in the prompt. Examples: "create a bar chart from this data...", "show me a pie chart of these sales numbers...".
- 'FILE_QA': This should ONLY be used if a file context is active AND the user is asking a question that is clearly about the content of that pre-uploaded file. Examples: "summarize this document", "what are the key points from the file?".
- 'CHAT': Use this for general conversation, greetings, creative writing, or any other request that doesn't fit the other categories.

Analyze the user's prompt and respond with ONLY a single JSON object indicating the determined intent.`;

    let userPrompt = `Prompt: "${prompt}"`;
    if (hasFileContext) {
        userPrompt += "\nA file is currently loaded in the context. If the prompt seems related to the file, choose FILE_QA.";
    }

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: userPrompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    intent: {
                        type: Type.STRING,
                        enum: hasFileContext ? ["SEARCH", "CHART", "FILE_QA", "CHAT"] : ["SEARCH", "CHART", "CHAT"],
                        description: "The user's intent."
                    }
                },
                required: ["intent"]
            },
        },
    });

    try {
        const json = JSON.parse(response.text.trim());
        // If the intent is FILE_QA but there's no file, fall back to CHAT or SEARCH.
        if (json.intent === 'FILE_QA' && !hasFileContext) {
            return prompt.toLowerCase().startsWith('who') || prompt.toLowerCase().startsWith('what') ? Intent.Search : Intent.Chat;
        }
        return json.intent as Intent;
    } catch (e) {
        console.error("Failed to parse intent routing JSON:", e);
        return Intent.Chat; // Default to chat on failure
    }
}


export async function* streamChat(prompt: string) {
    const response = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: prompt,
    });

    for await (const chunk of response) {
        yield chunk.text;
    }
}

export async function* streamSearchAndChat(prompt: string) {
    const responseStream = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    let fullResponse: any = null;
    for await (const chunk of responseStream) {
        if (!fullResponse) {
            fullResponse = chunk;
        } else {
            if (chunk.candidates) {
                fullResponse.candidates = chunk.candidates;
            }
        }
        const sources = fullResponse.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => c.web).filter(Boolean) ?? [];
        yield { text: chunk.text, sources };
    }
}


export async function* streamFileChat(prompt: string, fileContent: string) {
    const fullPrompt = `Based on the following document content, please answer the user's question. Be concise and helpful.

<document>
${fileContent}
</document>

User's Question: "${prompt}"
`;

    const response = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: fullPrompt,
    });

    for await (const chunk of response) {
        yield chunk.text;
    }
}

export async function generateChartData(prompt: string) {
    const systemInstruction = `
Analyze the user's prompt to generate a chart. The prompt will contain both a request (e.g., "create a bar chart") and the data itself (e.g., in CSV format).
Your task is to extract the data and the user's request from the prompt.
Then, determine the best chart type (bar, line, or pie) and structure the data into a valid JSON object for a charting library.
The output MUST be a single JSON object matching the provided schema. Do not include any other text or explanations.

- For pie charts, 'pieDataKey' must be the key for the numeric value and 'nameKey' is the key for the slice label.
- For bar/line charts, 'dataKey' is the key for the numeric value on the y-axis and 'nameKey' is the key for the label on the x-axis.
- Also, provide a 'suggestedQuestion' for a logical follow-up question the user might ask about the visualized data.
`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    type: {
                        type: Type.STRING,
                        enum: ["bar", "line", "pie"],
                        description: "The type of chart to render."
                    },
                    data: {
                        type: Type.ARRAY,
                        description: "The dataset for the chart, extracted from the prompt.",
                        items: {
                          type: Type.OBJECT,
                          properties: {},
                          additionalProperties: true
                        }
                    },
                    dataKey: {
                        type: Type.STRING,
                        description: "For bar/line charts, the key for the Y-axis values in the data array."
                    },
                    nameKey: {
                        type: Type.STRING,
                        description: "The key for the X-axis labels (bar/line) or pie slice labels."
                    },
                    pieDataKey: {
                        type: Type.STRING,
                        description: "For pie charts only, the key for the numerical value of each slice."
                    },
                    suggestedQuestion: {
                        type: Type.STRING,
                        description: "A suggested follow-up question about the data."
                    }
                },
                required: ["type", "data", "nameKey"]
            },
        },
    });

    try {
        const jsonText = response.text.trim();
        return JSON.parse(jsonText);
    } catch (e) {
        console.error("Failed to parse JSON from Gemini:", e);
        console.error("Raw response:", response.text);
        throw new Error("AI response was not valid JSON.");
    }
}
