import type { Conversation, ConversationStore, ConversationTableData } from "@/interfaces/conversation.interface";
import { conversationService } from "@/services/conversation.service";
import { formatDate } from "@/utils/date-formater";
import { defineStore } from "pinia";

export const useConversationStore = defineStore('conversation', {
    state: (): ConversationStore => ({
        isLoading: false,
        conversations: [],
        columns: [
            {
                title: 'Messages',
                dataIndex: 'content',
                key: 'content',
            },
            {
                title: 'Date',
                dataIndex: 'createdAt',
                key: 'createdAt',
            },
            {
                title: '',
                key: 'action',
                fixed: 'right',
                maxWidth: 20
            },
        ],
    }),
    actions: {
        async showConversation() {
            this.isLoading = true;

            try {
                const response = await conversationService.fetch();
                if (!response || !response.ok) {
                    return;
                }

                this.conversations = await response.json();
            } catch (err) {
                console.error('Failed to load conversations', err);
            } finally {
                this.isLoading = false;
            }
        }
    },
    getters: {
        getData: (state): ConversationTableData[] => {
            return state.conversations.map((item: Conversation) => {
                return {
                    id: item.conversationId,
                    content: item.content,
                    createdAt: item.createdAt
                }
            })
        }
    }
});