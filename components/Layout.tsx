
import React from 'react';
import { Tab } from '../types';
import { ChartIcon } from './icons/ChartIcon';
import { SearchIcon } from './icons/SearchIcon';
import { UploadIcon } from './icons/UploadIcon';
import { MicIcon } from './icons/MicIcon';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

const navItems = [
  { id: Tab.Chart, icon: ChartIcon },
  { id: Tab.Search, icon: SearchIcon },
  { id: Tab.FileQA, icon: UploadIcon },
  { id: Tab.Voice, icon: MicIcon },
];

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  return (
    <div className="flex h-screen w-full bg-gray-900 text-gray-100 font-sans">
      <nav className="w-20 bg-gray-950 p-3 flex flex-col items-center border-r border-gray-700/50">
        <div className="text-blue-400 font-bold text-lg mb-8 mt-2">AIB</div>
        <ul className="flex flex-col items-center space-y-4">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveTab(item.id)}
                className={`p-3 rounded-xl transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                  activeTab === item.id 
                    ? 'bg-blue-500/20 text-blue-300' 
                    : 'text-gray-400 hover:bg-gray-700/50 hover:text-white'
                }`}
                aria-label={item.id}
              >
                <item.icon className="w-6 h-6" />
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <main className="flex-1 flex flex-col h-screen">
        <header className="px-8 py-4 border-b border-gray-700/50">
          <h1 className="text-2xl font-bold tracking-wider text-white">AI App Builder</h1>
          <p className="text-gray-400 text-sm">{activeTab}</p>
        </header>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
