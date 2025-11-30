export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  isStreaming?: boolean;
  timestamp: Date;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

export interface UserInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

export interface MessageBubbleProps {
  message: Message;
}
