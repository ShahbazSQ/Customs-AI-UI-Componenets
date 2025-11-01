import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, MessageSquare, Loader2, Send, Mic, ChevronDown, Copy, ThumbsUp, ThumbsDown, RefreshCw, MicOff } from 'lucide-react';

export default function App() {
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', content: 'Hello! I am powered by Gemini AI. How can I assist you today?' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showApiInput, setShowApiInput] = useState(true);
  const [selectedModel, setSelectedModel] = useState('gemini-1.5-flash');
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        setError('Voice input error. Please try again.');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      setError('Voice input not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setError('');
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;
    
    if (!apiKey) {
      setError('Please enter your Gemini API key first');
      setShowApiInput(true);
      return;
    }

    const userMessage = inputValue;
    setInputValue('');
    setError('');
    
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: userMessage
              }]
            }]
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'API request failed');
      }

      const data = await response.json();
      const aiResponse = data.candidates[0].content.parts[0].text;
      
      setChatMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);
    } catch (err) {
      console.error('Error:', err);
      setError(err.message || 'Failed to get response. Check your API key and try again.');
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error. Please check your API key and try again.' 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyMessage = (content) => {
    navigator.clipboard.writeText(content);
  };

  const handleRegenerateResponse = async () => {
    if (chatMessages.length < 2) return;
    
    const lastUserMessage = [...chatMessages].reverse().find(msg => msg.role === 'user');
    if (!lastUserMessage) return;

    setChatMessages(prev => prev.slice(0, -1));
    setInputValue(lastUserMessage.content);
    setTimeout(() => handleSendMessage(), 100);
  };

  const saveApiKey = () => {
    if (apiKey.trim()) {
      setShowApiInput(false);
      setError('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                AI Studio
              </h1>
              <p className="text-xs text-slate-400">Powered by Gemini</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <select 
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="appearance-none bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 pr-10 cursor-pointer hover:bg-slate-700 transition-colors text-sm"
              >
                <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                <option value="gemini-pro">Gemini Pro</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" />
            </div>
            <button 
              onClick={() => setShowApiInput(!showApiInput)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors text-sm"
            >
              {apiKey ? 'Key Set' : 'Set API Key'}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800 overflow-hidden flex flex-col" style={{ height: '600px' }}>
            <div className="p-4 border-b border-slate-800 flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-purple-400" />
              <h2 className="font-semibold text-lg">Chat with Gemini AI</h2>
              {isLoading && <Loader2 className="w-4 h-4 animate-spin ml-auto" />}
            </div>

            {showApiInput && (
              <div className="p-4 bg-purple-900/20 border-b border-purple-800/50">
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your Gemini API key..."
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-sm outline-none focus:border-purple-500"
                  />
                  <button 
                    onClick={saveApiKey}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg hover:from-purple-500 hover:to-pink-500 transition-all text-sm font-medium"
                  >
                    Save
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Get your free API key at Google AI Studio
                </p>
              </div>
            )}

            {error && (
              <div className="mx-4 mt-4 p-3 bg-red-900/20 border border-red-800/50 rounded-lg text-sm text-red-400">
                {error}
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user' 
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600' 
                      : 'bg-slate-800 border border-slate-700'
                  }`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    {msg.role === 'assistant' && (
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-700">
                        <button 
                          onClick={() => handleCopyMessage(msg.content)}
                          className="p-1 hover:bg-slate-700 rounded transition-colors"
                          title="Copy"
                        >
                          <Copy className="w-4 h-4 text-slate-400" />
                        </button>
                        <button className="p-1 hover:bg-slate-700 rounded transition-colors" title="Like">
                          <ThumbsUp className="w-4 h-4 text-slate-400" />
                        </button>
                        <button className="p-1 hover:bg-slate-700 rounded transition-colors" title="Dislike">
                          <ThumbsDown className="w-4 h-4 text-slate-400" />
                        </button>
                        {idx === chatMessages.length - 1 && (
                          <button 
                            onClick={handleRegenerateResponse}
                            className="p-1 hover:bg-slate-700 rounded transition-colors ml-auto"
                            title="Regenerate"
                          >
                            <RefreshCw className="w-4 h-4 text-slate-400" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            
            <div className="p-4 border-t border-slate-800">
              <div className="flex items-center gap-3 bg-slate-800 rounded-xl p-2 border border-slate-700 focus-within:border-purple-500 transition-colors">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSendMessage()}
                  placeholder="Type your message..."
                  className="flex-1 bg-transparent outline-none px-2"
                  disabled={isLoading}
                />
                <button 
                  onClick={toggleVoiceInput}
                  className={`p-2 rounded-lg transition-colors ${
                    isListening 
                      ? 'bg-red-600 hover:bg-red-500' 
                      : 'hover:bg-slate-700'
                  }`}
                  title={isListening ? 'Stop listening' : 'Voice input'}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-slate-400" />}
                </button>
                <button 
                  onClick={handleSendMessage}
                  disabled={isLoading || !inputValue.trim()}
                  className="p-2 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg hover:from-purple-500 hover:to-pink-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </div>
              {isListening && (
                <p className="text-xs text-purple-400 mt-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                  Listening...
                </p>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800 p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <div className={`w-2 h-2 ${apiKey ? 'bg-green-500' : 'bg-yellow-500'} rounded-full animate-pulse`}></div>
                System Status
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Model</span>
                  <span className="text-purple-400 font-medium">{selectedModel}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">API Status</span>
                  <span className={`font-medium ${apiKey ? 'text-green-400' : 'text-yellow-400'}`}>
                    {apiKey ? 'Connected' : 'Not Set'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Messages</span>
                  <span className="text-blue-400 font-medium">{chatMessages.length}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800 p-6">
              <h3 className="font-semibold mb-4">Quick Prompts</h3>
              <div className="space-y-2">
                <button 
                  onClick={() => setInputValue('Write a Python function to sort a list')}
                  className="w-full text-left px-4 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors text-sm"
                >
                  Generate Code
                </button>
                <button 
                  onClick={() => setInputValue('Explain machine learning in simple terms')}
                  className="w-full text-left px-4 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors text-sm"
                >
                  Explain Concept
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}