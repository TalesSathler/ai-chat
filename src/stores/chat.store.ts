import { defineStore } from "pinia";
import { chatService } from "@/services/chat.service";
import { Prompt, Tokens, type ChatMessage, type ChatOllamaMessage, type ChatStore } from "@/interfaces/chat.interface";
import dayjs from "dayjs";

export const useChatStore = defineStore('chat', {
    state: (): ChatStore => ({
        uuid: '',
        messages: [],
        isLoading: false,
        isRecording: false,
        isAudioProcessing: false,
        controller: null,
        controllerVoice: null,
        form: {
            input: '',
            model: 'llama3.2:3b',
            tokens: Tokens.BALANCED,
            prompt: Prompt.GENERAL,
            tts: 'default',
            speed: 'normal'
        },
        audio: {
            sessionId: 0,
            index: 0,
            buffer: '',
            queue: [],
            stop: true
        }
    }),
    actions: {
        async submitMessage() {
            this.setUserMessage();

            this.isLoading = true;

            this.controller?.abort();
            this.controller = new AbortController();

            const input = this.form.input;
            this.form.input = '';

            try {
                const response = await chatService.sendMessage(
                    input,
                    this.uuid,
                    this.form,
                    this.controller?.signal
                );
                await this.readResponse(response);
            } catch (err) {
                console.error('Failed to send message', err);
                this.stopStream();
            }
        },
        async submitAudio(audio: Blob) {
            if (!audio) {
                return;
            }

            this.setUserMessage();

            this.isLoading = true;
            this.isRecording = false;

            this.controller?.abort();
            this.controller = new AbortController();

            try {
                const response = await chatService.sendAudio(
                    audio,
                    this.uuid,
                    this.form,
                    this.controller?.signal
                );
                await this.readResponse(response);
            } catch (err) {
                console.error('Failed to send audio', err);
                this.stopStream();
            }
        },
        async readResponse(response: Response) {
            this.loadMessages();

            if (!response.body) {
                throw new Error("Streaming not supported");
            }

            this.audio.stop = false;

            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let buffer = "";
            let pos = this.messages.length;

            while (true) {
                const { value, done } = await reader.read();
                if (done) {
                    break;
                }

                buffer += decoder.decode(value, { stream: true })
                const events = buffer.replace(/(?<!\n)\n{2}(?!\n)/g, '--data--').split("--data--");
                buffer = events.pop() || "";

                for (const event of events) {
                    if (event.startsWith("data: ")) {
                        this.setAIMessage(event.replace(/data: /g, ""), pos);
                    }
                }
            }

            this.isLoading = false;
        },
        stopStream() {
            this.controller?.abort();
            this.controllerVoice?.abort();
            this.isLoading = false;
            this.isRecording = false;
        },
        setUserMessage() {
            const userMessage: ChatMessage = {
                text: this.form.input,
                role: "user",
                date: dayjs().local().toISOString()
            }

            this.messages.push(userMessage);
        },
        setAIMessage(message: string, pos: number) {
            if (this.messages[pos] === undefined) {
                this.messages[pos] = {
                    text: message,
                    role: 'assistant',
                    date: dayjs().local().toISOString()
                };
                return;
            }

            this.messages[pos].text += message;
        },
        async loadMessages() {
            try {
                const response = await chatService.fetchUserMessage(this.uuid);
                if (!response.ok) {
                    return;
                }

                const data: ChatOllamaMessage | null = await response.json();
                if (!data) {
                    return;
                }

                const key = this.messages.length - 1;
                if (this.messages[key] && !this.messages[key]?.text) {
                    this.messages[key]['text'] = data.content;
                }
            } catch (err) {
                console.error('Failed to load messages', err);
            }
        },
        async getVoice(message: string) {
            this.controllerVoice?.abort();
            this.controllerVoice = new AbortController();

            try {
                const response = await chatService.fetchVoice(
                    message,
                    this.uuid,
                    this.form,
                    this.controllerVoice.signal
                );

                if (!response.body) {
                    throw new Error("Streaming not supported");
                }

                const reader = response.body.getReader();
                const chunks = [];

                while (true) {
                    const { value, done } = await reader.read();
                    if (done) break;

                    chunks.push(value);
                }

                const audioBlob = new Blob(chunks, { type: 'audio/mpeg' });
                const audioUrl = URL.createObjectURL(audioBlob);

                return {
                    audio_url: audioUrl
                };
            } catch (err) {
                console.error('Failed to get voice', err);
                this.stopStream();
            }
        },
        resetQueue() {
            this.audio.queue = [];
            this.audio.index = 0;
        },
        resetAudio() {
            this.audio.sessionId = 0;
            this.audio.buffer = "";
            this.isAudioProcessing = false;
        },
        handleRecordAudio() {
            this.isRecording = !this.isRecording;
        },
        prepareToNextAudio() {
            this.audio.index = 0;
            this.audio.buffer = "";
        },
        handleBuffer(newText: string): string[] {
            const delta = newText.substring(this.audio.index);

            this.audio.buffer += delta;
            this.audio.index = newText.length;

            return this.audio.buffer.split(/(?<=[.!?:;])(?:\s|\n)+/);
        },
        async showChat() {
            try {
                const response = await chatService.fetchMessages(this.uuid);
                if (!response.ok) {
                    return;
                }

                const data: ChatOllamaMessage[] | null = await response.json();
                if (!data) {
                    return;
                }

                data.forEach((item: ChatOllamaMessage) => {
                    this.messages.push({
                        text: item.content,
                        date: item.createdAt,
                        role: item.role,
                    });
                });
            } catch (err) {
                console.error('Failed to load chat', err);
            }
        },
    }
})
