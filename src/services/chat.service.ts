import type { ChatForm } from "@/interfaces/chat.interface";
import { env } from "@/config/env";

export const chatService = {
    async fetchMessages(uuid: string): Promise<Response> {
        return await fetch(`${env.apiBaseUrl}/chat/${uuid}?limit=10`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
            },
        })
    },
    async fetchUserMessage(uuid: string): Promise<Response> {
        return await fetch(`${env.apiBaseUrl}/chat/last-user-message/${uuid}`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
            },
        })
    },
    async sendMessage(message: string, uuid: string, form: ChatForm, signal?: AbortSignal): Promise<Response> {
        const { model, tokens, prompt } = form;

        return await fetch(`${env.apiBaseUrl}/chat/stream`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream'
            },
            body: JSON.stringify({
                message: message,
                conversation_id: uuid,
                model,
                tokens,
                prompt
            }),
            signal
        })
    },
    async sendAudio(audio: Blob, uuid: string, form: ChatForm, signal?: AbortSignal): Promise<Response> {
        const { model, tokens, prompt } = form;

        const formData = new FormData();
        formData.append('audio', audio, 'gravacao.webm');
        formData.append('conversation_id', uuid);
        formData.append('model', model);
        formData.append('tokens', tokens);
        formData.append('prompt', prompt);

        return await fetch(`${env.apiBaseUrl}/chat/audio/stream`, {
            method: 'POST',
            headers: {
                'Accept': 'text/event-stream'
            },
            body: formData,
            signal
        })
    },
    async fetchVoice(message: string, uuid: string, form: ChatForm, signal?: AbortSignal): Promise<Response> {
        const { model, tokens, prompt } = form;

        return await fetch(`${env.apiBaseUrl}/chat/voice`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream'
            },
            body: JSON.stringify({
                message: message,
                conversation_id: uuid,
                model,
                tokens,
                prompt,
            }),
            signal
        })
    },
}