
import React from 'react';
import { ChartData } from '../types';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

interface ChartViewProps {
    chartData: ChartData;
    onElementClick?: (prompt: string) => void;
}

const ChartView: React.FC<ChartViewProps> = ({ chartData, onElementClick }) => {
    const { type, data, dataKey, nameKey, pieDataKey } = chartData;

    const handleBarClick = (data: any) => {
        if (onElementClick && data && data[nameKey]) {
            const prompt = `Tell me more about ${data[nameKey]}.`;
            onElementClick(prompt);
        }
    };

    return (
        <ResponsiveContainer width="100%" height={400}>
            {type === 'bar' ? (
                <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                    <XAxis dataKey={nameKey} stroke="#A0AEC0" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#A0AEC0" tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }} />
                    <Legend />
                    <Bar dataKey={dataKey} fill="#3B82F6" onClick={handleBarClick} cursor="pointer" />
                </BarChart>
            ) : type === 'line' ? (
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                    <XAxis dataKey={nameKey} stroke="#A0AEC0" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#A0AEC0" tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }} />
                    <Legend />
                    <Line type="monotone" dataKey={dataKey} stroke="#34D399" strokeWidth={2} />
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
};

export default ChartView;
