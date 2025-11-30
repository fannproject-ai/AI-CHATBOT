import React from 'react';

interface VoiceOverlayProps {
  isActive: boolean;
  onDisconnect: () => void;
}

const VoiceOverlay: React.FC<VoiceOverlayProps> = ({ isActive, onDisconnect }) => {
  if (!isActive) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#1e1b4b] to-slate-900 text-white transition-all duration-500 animate-fade-in-up">
      <div className="flex-1 flex flex-col items-center justify-center w-full relative overflow-hidden">
        
        {/* Background Ambient Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-600/30 rounded-full blur-[100px] animate-pulse"></div>
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-fuchsia-600/20 rounded-full blur-[80px]"></div>

        {/* Status Text */}
        <div className="mb-16 text-center z-10">
            <h2 className="text-3xl font-bold mb-2 tracking-tight">Panggilan Suara</h2>
            <p className="text-indigo-200/80 font-medium tracking-wide text-sm uppercase">Terhubung dengan AI Friend</p>
        </div>

        {/* Visualizer Animation */}
        <div className="relative flex items-center justify-center z-10">
          <span className="absolute inline-flex h-64 w-64 rounded-full bg-indigo-500 opacity-5 animate-[ping_3s_ease-in-out_infinite]"></span>
          <span className="absolute inline-flex h-48 w-48 rounded-full bg-indigo-400 opacity-10 animate-[ping_3s_ease-in-out_infinite_0.5s]"></span>
          <span className="absolute inline-flex h-32 w-32 rounded-full bg-indigo-500 opacity-20 animate-[pulse_2s_ease-in-out_infinite]"></span>
          
          <div className="relative z-10 w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-[0_0_60px_rgba(99,102,241,0.5)] border-4 border-indigo-400/30">
             <span className="text-4xl animate-bounce">🎙️</span>
          </div>
        </div>

        <p className="mt-16 text-sm text-slate-300/70 max-w-xs text-center px-6 font-light z-10 leading-relaxed">
            Mode percakapan aktif. <br/> Bicara santai, aku mendengarkan.
        </p>
      </div>

      {/* Footer Controls */}
      <div className="pb-16 w-full flex justify-center z-10">
        <button
          onClick={onDisconnect}
          className="group flex items-center gap-4 px-8 py-4 bg-white/10 hover:bg-red-500/90 backdrop-blur-md rounded-full border border-white/10 shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95"
        >
          <span className="bg-red-500 group-hover:bg-white/20 p-2 rounded-full text-white transition-colors">
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06zM18.584 5.106a.75.75 0 011.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 11-1.06-1.06 8.25 8.25 0 000-11.668.75.75 0 010-1.06z" />
                <path d="M15.932 7.757a.75.75 0 011.061 0 6 6 0 010 8.486.75.75 0 01-1.06-1.061 4.5 4.5 0 000-6.364.75.75 0 010-1.06z" />
              </svg>
          </span>
          <span className="font-semibold text-white tracking-wide">Akhiri Panggilan</span>
        </button>
      </div>
    </div>
  );
};

export default VoiceOverlay;