import { GoogleGenAI, Chat, GenerateContentResponse, Modality, LiveServerMessage } from "@google/genai";
import { SYSTEM_INSTRUCTION, VOICE_SYSTEM_INSTRUCTION } from "../constants";

// Initialize the API client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

let chatSession: Chat | null = null;

/**
 * Initializes or retrieves the active chat session.
 * Uses the Flash model for low latency and conversational fluidity.
 */
export const getChatSession = (): Chat => {
  if (!chatSession) {
    chatSession = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });
  }
  return chatSession;
};

/**
 * Sends a message to the Gemini API and yields chunks of text as they stream in.
 */
export async function* sendMessageStream(message: string): AsyncGenerator<string, void, unknown> {
  const chat = getChatSession();
  
  try {
    const streamResult = await chat.sendMessageStream({
      message: message,
    });

    for await (const chunk of streamResult) {
      const c = chunk as GenerateContentResponse;
      if (c.text) {
        yield c.text;
      }
    }
  } catch (error) {
    console.error("Error in geminiService:", error);
    throw error;
  }
}

/**
 * Reset the chat session (clear history context).
 */
export const resetSession = () => {
  chatSession = null;
};

// --- LIVE API (VOICE MODE) IMPLEMENTATION ---

// Helper: Convert Float32Array from AudioContext to PCM16-encoded string for Gemini
function float32ToBase64PCM16(float32Arr: Float32Array): string {
  const int16Arr = new Int16Array(float32Arr.length);
  for (let i = 0; i < float32Arr.length; i++) {
    // Clamp values between -1 and 1 and scale to 16-bit integer range
    const s = Math.max(-1, Math.min(1, float32Arr[i]));
    int16Arr[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  
  // Convert Int16Array to binary string
  let binary = '';
  const bytes = new Uint8Array(int16Arr.buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Helper: Decode Base64 string from Gemini to Uint8Array (PCM)
function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper: Convert PCM16 Uint8Array to AudioBuffer
function pcm16ToAudioBuffer(data: Uint8Array, ctx: AudioContext, sampleRate: number): AudioBuffer {
  const dataInt16 = new Int16Array(data.buffer);
  const buffer = ctx.createBuffer(1, dataInt16.length, sampleRate);
  const channelData = buffer.getChannelData(0);
  
  for (let i = 0; i < dataInt16.length; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
}

export class VoiceClient {
  private inputContext: AudioContext | null = null;
  private outputContext: AudioContext | null = null;
  private inputStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sourceInput: MediaStreamAudioSourceNode | null = null;
  private nextStartTime: number = 0;
  private isConnected: boolean = false;
  private session: any = null; // Holds the active Gemini Live session

  async connect(onDisconnect: () => void) {
    if (this.isConnected) return;

    try {
      // 1. Setup Audio Contexts
      // Input: 16kHz for Gemini
      this.inputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      // Output: 24kHz from Gemini
      this.outputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      // 2. Get Microphone Access
      this.inputStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // 3. Connect to Gemini Live API
      // Using gemini-2.5-flash-native-audio-preview-09-2025 as requested for "native audio"
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }, // Options: Puck, Charon, Kore, Fenrir, Zephyr
          },
          systemInstruction: VOICE_SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onopen: () => {
            console.log("Gemini Live Session Opened");
            this.isConnected = true;
            this.setupAudioProcessing(sessionPromise);
          },
          onmessage: async (message: LiveServerMessage) => {
             // Handle incoming audio from model
             const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (audioData && this.outputContext) {
               this.queueAudioOutput(audioData);
             }
             
             // Handle session close
             if (message.serverContent?.turnComplete && !this.isConnected) {
                // cleanup if needed
             }
          },
          onclose: () => {
            console.log("Gemini Live Session Closed");
            this.cleanup();
            onDisconnect();
          },
          onerror: (err) => {
            console.error("Gemini Live Session Error:", err);
            this.cleanup();
            onDisconnect();
          }
        }
      });
      
      this.session = sessionPromise; // Keep reference to promise

    } catch (error) {
      console.error("Failed to connect to Voice Client:", error);
      this.cleanup();
      onDisconnect();
      throw error;
    }
  }

  private setupAudioProcessing(sessionPromise: Promise<any>) {
    if (!this.inputContext || !this.inputStream) return;

    this.sourceInput = this.inputContext.createMediaStreamSource(this.inputStream);
    // Buffer size 4096 provides a good balance between latency and processing frequency
    this.processor = this.inputContext.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const base64PCM = float32ToBase64PCM16(inputData);

      // Send to Gemini
      sessionPromise.then((session) => {
        session.sendRealtimeInput({
          media: {
            mimeType: 'audio/pcm;rate=16000',
            data: base64PCM
          }
        });
      });
    };

    this.sourceInput.connect(this.processor);
    this.processor.connect(this.inputContext.destination);
  }

  private async queueAudioOutput(base64Data: string) {
    if (!this.outputContext) return;

    try {
      const pcmData = base64ToUint8Array(base64Data);
      const audioBuffer = pcm16ToAudioBuffer(pcmData, this.outputContext, 24000);
      
      const source = this.outputContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.outputContext.destination);
      
      // Ensure gapless playback
      const currentTime = this.outputContext.currentTime;
      if (this.nextStartTime < currentTime) {
        this.nextStartTime = currentTime;
      }
      
      source.start(this.nextStartTime);
      this.nextStartTime += audioBuffer.duration;
      
    } catch (e) {
      console.error("Error decoding audio output:", e);
    }
  }

  disconnect() {
    this.cleanup();
  }

  private cleanup() {
    this.isConnected = false;
    
    // Close session
    if (this.session) {
       this.session.then((s: any) => s.close?.());
       this.session = null;
    }

    // Stop tracks
    this.inputStream?.getTracks().forEach(track => track.stop());
    
    // Disconnect nodes
    this.sourceInput?.disconnect();
    this.processor?.disconnect();
    
    // Close contexts
    this.inputContext?.close();
    this.outputContext?.close();
    
    this.inputStream = null;
    this.sourceInput = null;
    this.processor = null;
    this.inputContext = null;
    this.outputContext = null;
    this.nextStartTime = 0;
  }
}