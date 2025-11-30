import React from 'react';

const TypingIndicator: React.FC = () => {
  return (
    <div className="flex items-center space-x-1.5 p-4 bg-white/80 backdrop-blur-sm rounded-[20px] rounded-bl-sm shadow-sm w-fit border border-white/60">
      <div className="w-2 h-2 bg-indigo-400 rounded-full typing-dot"></div>
      <div className="w-2 h-2 bg-purple-400 rounded-full typing-dot"></div>
      <div className="w-2 h-2 bg-pink-400 rounded-full typing-dot"></div>
    </div>
  );
};

export default TypingIndicator;