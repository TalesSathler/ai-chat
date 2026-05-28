export enum Prompt {
    ENGLISH_KIND = 1,
    GENERAL = 2,
    FRENCH_TEACHER = 3,
}

export enum Tokens {
    FAST = 2048,
    BALANCED = 4096,
    SLOW = 8192,
}

export interface ChatForm {
    input: string;
    model: string,
    tokens: Tokens,
    prompt: Prompt,
    tts: 'piper' | 'default'
    speed: 'fast' | 'normal' | 'slow'
}

export interface ChatStore {
    uuid: string,
    form: ChatForm,
    messages: ChatMessage[],
    isLoading: boolean,
    isRecording: boolean,
    isAudioProcessing: boolean,
    controller: AbortController | null,
    controllerVoice: AbortController | null,
    audio: {
        sessionId: number,
        index: number,
        buffer: string,
        queue: HTMLAudioElement[],
        stop: boolean
    }
}

export interface ChatMessage {
    text: string,
    date: string,
    role: 'user' | 'assistant',
}

export interface ChatOllamaMessage {
    conversationId: string;
    role: 'user' | 'assistant',
    content: string;
    createdAt: string;
}