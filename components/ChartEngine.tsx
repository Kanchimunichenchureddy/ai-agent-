
import React, { useState, useCallback } from 'react';
import { generateChartData } from '../services/geminiService';
import { ChartData } from '../types';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const ChartEngine: React.FC = () => {
    const [dataInput, setDataInput] = useState<string>('Region,Sales\nNorth,5000\nSouth,8000\nEast,7500\nWest,6200');
    const [query, setQuery] = useState<string>('Show me a bar chart of sales by region');
    const [chartData, setChartData] = useState<ChartData | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const content = e.target?.result as string;
                setDataInput(content);
            };
            reader.readAsText(file);
        }
    };

    const handleSubmit = async (e?: React.FormEvent<HTMLFormElement>, newQuery?: string) => {
        if(e) e.preventDefault();
        const currentQuery = newQuery || query;
        if (!dataInput.trim() || !currentQuery.trim()) {
            setError('Please provide both data and a query.');
            return;
        }

        setIsLoading(true);
        setError('');
        setChartData(null);

        try {
            // FIX: The generateChartData function expects a single string prompt.
            // We combine the query and the data into one prompt for the service.
            const fullPrompt = `${currentQuery}\n\nData:\n${dataInput}`;
            const result = await generateChartData(fullPrompt);
            setChartData(result);
        } catch (err: any) {
            setError(`Failed to generate chart: ${err.message}`);
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const renderChart = useCallback(() => {
        if (!chartData) return null;
        
        const { type, data, dataKey, nameKey, pieDataKey } = chartData;

        return (
             <ResponsiveContainer width="100%" height={400}>
                {/* FIX: Use a ternary operator to ensure only one child element is rendered within ResponsiveContainer. */}
                {type === 'bar' ? (
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                        <XAxis dataKey={nameKey} stroke="#A0AEC0" />
                        <YAxis stroke="#A0AEC0" />
                        <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}/>
                        <Legend />
                        <Bar dataKey={dataKey} fill="#3B82F6" />
                    </BarChart>
                ) : type === 'line' ? (
                    <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                        <XAxis dataKey={nameKey} stroke="#A0AEC0" />
                        <YAxis stroke="#A0AEC0" />
                        <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}/>
                        <Legend />
                        <Line type="monotone" dataKey={dataKey} stroke="#34D399" />
                    </LineChart>
                ) : type === 'pie' ? (
                    <PieChart>
                        <Pie data={data} dataKey={pieDataKey || dataKey} nameKey={nameKey} cx="50%" cy="50%" outerRadius={150} fill="#8884d8" label>
                            {data.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }} />
                        <Legend />
                    </PieChart>
                ) : null}
            </ResponsiveContainer>
        );

    }, [chartData]);
    
    return (
        <div className="max-w-6xl mx-auto flex flex-col h-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
                <div className="bg-gray-800/50 rounded-lg p-6 flex flex-col">
                    <h2 className="text-xl font-semibold mb-4 text-white">Input Data</h2>
                    <textarea
                        value={dataInput}
                        onChange={(e) => setDataInput(e.target.value)}
                        className="w-full h-full flex-1 bg-gray-900 border border-gray-700 rounded-md p-3 text-gray-200 resize-none focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        placeholder="Paste your CSV data here or upload a file..."
                    />
                     <div className="mt-4">
                        <label htmlFor="file-upload" className="cursor-pointer bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md transition-colors">
                            Upload .csv or .txt
                        </label>
                        <input id="file-upload" type="file" className="hidden" accept=".csv,.txt" onChange={handleFileChange} />
                    </div>
                </div>

                <div className="bg-gray-800/50 rounded-lg p-6 flex flex-col">
                     <h2 className="text-xl font-semibold mb-4 text-white">Chart Output</h2>
                    <div className="flex-1 flex items-center justify-center bg-gray-900 rounded-md p-4 min-h-[400px]">
                        {isLoading ? (
                            <div className="flex flex-col items-center">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400"></div>
                                <p className="mt-4 text-gray-300">AI is generating your chart...</p>
                            </div>
                        ) : error ? (
                            <div className="text-red-400 text-center">{error}</div>
                        ) : chartData ? (
                            renderChart()
                        ) : (
                             <div className="text-gray-500 text-center">Your generated chart will appear here.</div>
                        )}
                    </div>
                    {chartData?.suggestedQuestion && !isLoading && (
                        <div className="mt-4 text-sm text-gray-400">
                           <span className="font-semibold">Next up:</span>
                           <button onClick={() => {
                                setQuery(chartData.suggestedQuestion!);
                                handleSubmit(undefined, chartData.suggestedQuestion!);
                            }} 
                            className="ml-2 text-blue-400 hover:underline">
                             {chartData.suggestedQuestion}
                           </button>
                        </div>
                    )}
                </div>
            </div>
            
            <form onSubmit={handleSubmit} className="mt-6">
                <div className="flex items-center bg-gray-800 rounded-lg p-2 border border-gray-700 focus-within:ring-2 focus-within:ring-blue-500">
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="flex-1 bg-transparent p-2 text-white placeholder-gray-400 focus:outline-none"
                        placeholder="Describe the chart you want to create..."
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="bg-blue-600 text-white font-semibold py-2 px-5 rounded-md hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors"
                    >
                        {isLoading ? 'Generating...' : 'Generate Chart'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ChartEngine;