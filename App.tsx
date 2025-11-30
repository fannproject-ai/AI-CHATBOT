import React, { useState, useEffect, useRef } from 'react';
import { Message } from './types';
import { sendMessageStream, resetSession, VoiceClient } from './services/geminiService';
import MessageBubble from './components/MessageBubble';
import InputArea from './components/InputArea';
import TypingIndicator from './components/TypingIndicator';
import VoiceOverlay from './components/VoiceOverlay';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const voiceClientRef = useRef<VoiceClient | null>(null);

  // Initial welcome message
  useEffect(() => {
    setMessages([
      {
        id: 'init-1',
        role: 'model',
        content: "Halo! Aku AI Talk Friend. ✨\n\nAku siap jadi teman curhat kamu yang suportif atau partner brainstorming yang cerdas. Mau ngobrolin apa hari ini?",
        timestamp: new Date(),
      }
    ]);
  }, []);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (text: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newMessage]);
    setIsLoading(true);

    try {
      const aiMessageId = (Date.now() + 1).toString();
      const aiPlaceholder: Message = {
        id: aiMessageId,
        role: 'model',
        content: '',
        isStreaming: true,
        timestamp: new Date(),
      };
      
      setMessages((prev) => [...prev, aiPlaceholder]);

      let fullContent = '';
      const stream = sendMessageStream(text);
      
      for await (const chunk of stream) {
        fullContent += chunk;
        setMessages((prev) => 
          prev.map((msg) => 
            msg.id === aiMessageId 
              ? { ...msg, content: fullContent } 
              : msg
          )
        );
      }

      setMessages((prev) => 
        prev.map((msg) => 
          msg.id === aiMessageId 
            ? { ...msg, isStreaming: false } 
            : msg
        )
      );

    } catch (error) {
      console.error("Failed to send message:", error);
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        content: "Oops, koneksiku agak terputus. 🤕 Coba ulangi lagi ya?",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    if (window.confirm("Mulai obrolan baru yang fresh?")) {
      resetSession();
      setMessages([{
        id: Date.now().toString(),
        role: 'model',
        content: "Halaman baru! 🌟 Cerita apa yang mau kita tulis sekarang?",
        timestamp: new Date(),
      }]);
    }
  };

  const toggleVoiceMode = async () => {
    if (isVoiceMode) {
      voiceClientRef.current?.disconnect();
      voiceClientRef.current = null;
      setIsVoiceMode(false);
    } else {
      try {
        const client = new VoiceClient();
        await client.connect(() => {
          setIsVoiceMode(false);
        });
        voiceClientRef.current = client;
        setIsVoiceMode(true);
      } catch (error) {
        alert("Gagal memulai mode suara. Pastikan mikrofon diizinkan.");
      }
    }
  };

  return (
    <div className="relative flex flex-col h-screen overflow-hidden bg-[#f0f4f8]">
      {/* Aesthetic Background Mesh */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-300/30 rounded-full blur-[100px] mix-blend-multiply animate-blob"></div>
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-300/30 rounded-full blur-[100px] mix-blend-multiply animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-[600px] h-[600px] bg-pink-300/30 rounded-full blur-[100px] mix-blend-multiply animate-blob animation-delay-4000"></div>
      </div>

      <VoiceOverlay isActive={isVoiceMode} onDisconnect={toggleVoiceMode} />

      {/* Floating Glass Header */}
      <header className="absolute top-0 left-0 right-0 z-30 flex justify-center pt-4 px-4">
        <div className="w-full max-w-4xl bg-white/70 backdrop-blur-xl border border-white/50 shadow-sm rounded-2xl px-5 py-3 flex items-center justify-between">
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg shadow-lg shadow-indigo-500/20">
                ✨
              </div>
              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-400 border-2 border-white rounded-full"></div>
            </div>
            <div className="flex flex-col">
              <h1 className="font-bold text-slate-800 text-base leading-none tracking-tight">AI Talk Friend</h1>
              <span className="text-[11px] font-medium text-slate-500 mt-1">Always here for you</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleVoiceMode}
              className="p-2.5 rounded-xl text-indigo-600 bg-indigo-50/80 hover:bg-indigo-100 border border-indigo-100 transition-all hover:scale-105 active:scale-95 group"
              title="Voice Call"
            >
               <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 group-hover:animate-pulse">
                <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06zM18.584 5.106a.75.75 0 011.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 11-1.06-1.06 8.25 8.25 0 000-11.668.75.75 0 010-1.06z" />
                <path d="M15.932 7.757a.75.75 0 011.061 0 6 6 0 010 8.486.75.75 0 01-1.06-1.061 4.5 4.5 0 000-6.364.75.75 0 010-1.06z" />
              </svg>
            </button>

            <button 
              onClick={handleReset}
              className="p-2.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50/80 border border-transparent hover:border-red-100 transition-all active:scale-95"
              title="Reset Chat"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3l-3 3" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main Chat Area */}
      <main className="flex-1 overflow-y-auto z-10 pt-24 pb-4 px-4 scroll-smooth">
        <div className="max-w-3xl mx-auto flex flex-col gap-6">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          
          {isLoading && messages.length > 0 && messages[messages.length - 1].content === '' && (
            <div className="flex justify-start ml-12 animate-fade-in-up">
               <TypingIndicator />
            </div>
          )}
          
          <div ref={messagesEndRef} className="h-24 md:h-28" /> {/* Spacer for floating input */}
        </div>
      </main>

      {/* Input Area */}
      <InputArea onSendMessage={handleSendMessage} isLoading={isLoading} />
    </div>
  );
};

export default App;