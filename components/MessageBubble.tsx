import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';

interface MessageBubbleProps {
  message: Message;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSpeaking]);

  const cleanTextForTTS = (text: string) => {
    return text
      .replace(/[*#`_~[\]()]/g, '')
      .replace(/```[\s\S]*?```/g, 'Berikut adalah kodenya.')
      .replace(/https?:\/\/\S+/g, 'link disertakan');
  };

  const toggleSpeech = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      const textToSpeak = cleanTextForTTS(message.content);
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = 'id-ID';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in-up group`}>
      <div className={`flex max-w-[90%] md:max-w-[80%] gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center shadow-sm mt-auto mb-1 
          ${isUser 
            ? 'bg-gradient-to-tr from-fuchsia-500 to-indigo-500 text-white' 
            : 'bg-white text-indigo-600 border border-indigo-50'
          }`}
        >
          {isUser ? (
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
            </svg>
          ) : (
             <span className="text-lg">🤖</span>
          )}
        </div>

        {/* Bubble */}
        <div className="flex flex-col">
          <div
            className={`relative px-5 py-3.5 shadow-sm text-[15px] leading-relaxed transition-all
            ${
              isUser
                ? 'bg-gradient-to-br from-indigo-500 via-purple-500 to-fuchsia-500 text-white rounded-[20px] rounded-br-sm shadow-indigo-500/20'
                : 'bg-white/90 backdrop-blur-sm text-slate-700 border border-white/60 rounded-[20px] rounded-bl-sm shadow-slate-200/50 markdown-body'
            }
            `}
          >
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : (
              <ReactMarkdown
                components={{
                    a: ({ node, ...props }) => <a className="text-indigo-600 hover:text-indigo-800 font-medium underline decoration-indigo-300" target="_blank" rel="noopener noreferrer" {...props} />,
                    ul: ({ node, ...props }) => <ul className="list-disc ml-4 my-2 space-y-1" {...props} />,
                    ol: ({ node, ...props }) => <ol className="list-decimal ml-4 my-2 space-y-1" {...props} />,
                    li: ({ node, ...props }) => <li className="" {...props} />,
                    strong: ({ node, ...props }) => <strong className="font-semibold text-slate-900" {...props} />,
                    blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-indigo-300 pl-4 italic text-slate-500 my-3 bg-indigo-50/50 py-1 rounded-r" {...props} />,
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}
          </div>
          
          {/* Timestamp & Actions */}
          <div className={`text-[10px] mt-1.5 opacity-60 flex items-center gap-2 px-1 ${isUser ? 'justify-end text-slate-500' : 'justify-start text-slate-400'}`}>
             <span>{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
             
             {!isUser && !message.isStreaming && message.content && (
               <button 
                  onClick={toggleSpeech}
                  className={`ml-1 p-1 rounded-full hover:bg-slate-200/50 transition-colors ${isSpeaking ? 'text-indigo-500 animate-pulse bg-indigo-50' : ''}`}
                  title={isSpeaking ? "Stop" : "Listen"}
               >
                  {isSpeaking ? (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                      <path fillRule="evenodd" d="M4.5 7.5a3 3 0 013-3h9a3 3 0 013 3v9a3 3 0 01-3 3h-9a3 3 0 01-3-3v-9z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                      <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06zM18.584 5.106a.75.75 0 011.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 11-1.06-1.06 8.25 8.25 0 000-11.668.75.75 0 010-1.06z" />
                      <path d="M15.932 7.757a.75.75 0 011.061 0 6 6 0 010 8.486.75.75 0 01-1.06-1.061 4.5 4.5 0 000-6.364.75.75 0 010-1.06z" />
                    </svg>
                  )}
               </button>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;