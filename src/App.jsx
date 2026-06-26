import { useState, useEffect, useRef } from 'react';
import { Send, Settings, Menu, X, ChevronDown, ChevronUp, AlertCircle, Trash2, Bot } from 'lucide-react';
import { PERSONAS } from './personas';

const MessageBubble = ({ message, persona }) => {
  const [showThought, setShowThought] = useState(false);
  const isUser = message.role === 'user';
  let thoughtProcess = null;
  let displayContent = message.content;

  if (!isUser) {
    const thoughtMatch = message.content.match(/<thinking>(.*?)<\/thinking>/s);
    if (thoughtMatch) {
      thoughtProcess = thoughtMatch[1].trim();
      displayContent = message.content.replace(/<thinking>.*?<\/thinking>/s, '').trim();
    }
  }

  return (
    <div className={`flex w-full mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold mr-3 mt-1 ${persona.color}`}>
          {persona.avatar}
        </div>
      )}
      <div className={`max-w-[85%] md:max-w-[75%] ${isUser ? 'order-1' : 'order-2'}`}>
        <div className={`px-4 py-3 rounded-2xl ${
          isUser 
            ? 'bg-blue-600 text-white rounded-tr-sm' 
            : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'
        }`}>
          {thoughtProcess && (
            <div className="mb-3 w-full">
              <button 
                onClick={() => setShowThought(!showThought)} 
                className="flex items-center space-x-1 text-xs font-semibold text-gray-500 hover:text-gray-700 bg-gray-50 px-2 py-1 rounded border border-gray-200"
              >
                {showThought ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                <span>View internal reasoning</span>
              </button>
              {showThought && (
                <div className="mt-2 p-3 bg-gray-50 rounded text-sm text-gray-600 border-l-2 border-gray-300">
                  {thoughtProcess}
                </div>
              )}
            </div>
          )}
          <div className="whitespace-pre-wrap leading-relaxed">{displayContent}</div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [activePersona, setActivePersona] = useState(PERSONAS[0]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const messagesEndRef = useRef(null);

  const envKey = import.meta.env.VITE_GEMINI_API_KEY;
  const [localApiKey, setLocalApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const effectiveKey = envKey || localApiKey;

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => { scrollToBottom(); }, [messages, isLoading]);

  const streamResponse = (fullText, messageIndex) => {
    if (!fullText) {
      setIsLoading(false);
      return;
    }

    let index = 0;
    const interval = window.setInterval(() => {
      setMessages(prev => prev.map((msg, idx) => {
        if (idx !== messageIndex) return msg;
        return { ...msg, content: msg.content + fullText[index] };
      }));

      index += 1;
      if (index >= fullText.length) {
        window.clearInterval(interval);
        setIsLoading(false);
      }
    }, 20);
  };

  const handleSend = async (text) => {
    if (!text.trim() || isLoading) return;
    if (!effectiveKey) {
      setError("API Key missing. Please add it to the settings panel.");
      return;
    }

    const newUserMsg = { role: 'user', content: text };
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    setIsLoading(true);
    setError('');

    let assistantMessageIndex = -1;
    setMessages(prev => {
      const next = [...prev, { role: 'model', content: '' }];
      assistantMessageIndex = next.length - 1;
      return next;
    });

    try {
      const history = [...messages, newUserMsg].map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));

      const modelsToTry = [
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
        'gemini-2.5-pro',
        'gemini-3.1-flash-preview'
      ];

      let lastError = null;
      let textResponse = null;

      for (const model of modelsToTry) {
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${effectiveKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: history,
              systemInstruction: { parts: [{ text: activePersona.systemPrompt }] }
            })
          });

          if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.error?.message || `API Error: ${res.status}`);
          }
          
          const data = await res.json();
          textResponse = data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
          break;
        } catch (err) {
          lastError = err;
          if (!err.message.includes("high demand") && !err.message.includes("overloaded")) {
            break;
          }
        }
      }

      if (!textResponse && lastError) throw lastError;

      streamResponse(textResponse, assistantMessageIndex);
    } catch (err) {
      setMessages(prev => prev.filter((_, idx) => idx !== assistantMessageIndex));
      setError(`Error: ${err.message}`);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/30 z-20 md:hidden" 
          onClick={() => setIsSidebarOpen(false)} 
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 w-72 bg-white border-r border-gray-200 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-200 z-30 flex flex-col`}>
        <div className="p-4 border-b border-gray-200 flex justify-between items-center">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <Bot size={20} className="text-blue-600" />
            Scaler AI
          </h1>
          <button className="md:hidden text-gray-500 hover:text-gray-900" onClick={() => setIsSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase px-2 py-1">Personas</p>
          {PERSONAS.map(p => (
            <button 
              key={p.id} 
              onClick={() => { setActivePersona(p); setMessages([]); setIsSidebarOpen(false); }} 
              className={`w-full flex items-center p-3 rounded-lg transition-colors ${
                activePersona.id === p.id 
                  ? 'bg-blue-50 text-blue-900 border border-blue-100' 
                  : 'hover:bg-gray-100 text-gray-700 border border-transparent'
              }`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${p.color}`}>
                {p.avatar}
              </div>
              <div className="ml-3 text-left">
                <div className="font-medium text-sm">{p.name}</div>
                <div className="text-xs opacity-70 truncate w-40">{p.role}</div>
              </div>
            </button>
          ))}
        </div>

        {/* API Settings */}
        {!envKey && (
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center gap-2 mb-2 text-gray-600">
              <Settings size={14} /><label className="text-xs font-semibold">API Key</label>
            </div>
            <input 
              type="password" 
              placeholder="Paste Gemini key..." 
              value={localApiKey}
              onChange={(e) => { setLocalApiKey(e.target.value); localStorage.setItem('gemini_api_key', e.target.value); }}
              className="w-full bg-white border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-blue-500"
            />
          </div>
        )}
      </div>

      {/* Main Chat */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4">
          <div className="flex items-center space-x-3">
            <button className="md:hidden p-1.5 text-gray-500 hover:bg-gray-100 rounded" onClick={() => setIsSidebarOpen(true)}>
              <Menu size={20} />
            </button>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs ${activePersona.color}`}>
              {activePersona.avatar}
            </div>
            <h2 className="font-semibold text-gray-800">{activePersona.name}</h2>
          </div>
          <button 
            onClick={() => setMessages([])} 
            className="text-gray-400 hover:text-red-500 p-2 rounded flex items-center gap-1.5 text-sm font-medium transition-colors"
          >
            <Trash2 size={16} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center max-w-lg mx-auto text-center px-4">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold mb-4 ${activePersona.color}`}>
                {activePersona.avatar}
              </div>
              <h2 className="text-2xl font-bold mb-2 text-gray-900">Talk to {activePersona.name.split(' ')[0]}</h2>
              <p className="text-gray-600 mb-8">{activePersona.greeting}</p>
              
              <div className="w-full space-y-2">
                <p className="text-xs font-semibold text-gray-500 text-left mb-2">Suggested questions</p>
                {activePersona.suggestions.map((s, i) => (
                  <button 
                    key={i} 
                    onClick={() => handleSend(s)} 
                    className="w-full p-3 bg-white border border-gray-200 hover:border-blue-400 hover:bg-blue-50 rounded-xl text-sm text-left transition-colors flex justify-between items-center text-gray-700"
                  >
                    <span>{s}</span>
                    <Send size={14} className="text-gray-400" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              {messages.map((msg, i) => <MessageBubble key={i} message={msg} persona={activePersona} />)}
              {isLoading && (
                <div className="flex w-full mb-4 justify-start">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold mr-3 mt-1 ${activePersona.color}`}>
                    {activePersona.avatar}
                  </div>
                  <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5 text-gray-500">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-pulse" />
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-pulse delay-100" />
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-pulse delay-200" />
                  </div>
                </div>
              )}
              {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg border border-red-200 text-sm flex items-center gap-2">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}
              <div ref={messagesEndRef} className="h-2" />
            </div>
          )}
        </div>

        <footer className="p-4 bg-white border-t border-gray-200">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="max-w-3xl mx-auto relative">
            <textarea 
              value={input} 
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(input);
                }
              }}
              placeholder={`Message ${activePersona.name.split(' ')[0]}...`}
              className="w-full bg-gray-100 border border-transparent rounded-xl py-3 pl-4 pr-12 text-sm focus:border-blue-500 focus:bg-white outline-none resize-none transition-colors"
              rows={1}
            />
            <button 
              type="submit" 
              disabled={!input.trim() || isLoading} 
              className="absolute right-2 bottom-2 p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
            >
              <Send size={16}/>
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
}