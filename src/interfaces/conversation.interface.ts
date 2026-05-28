import type { TableColumn } from "./table.interface"

export interface Conversation {
    conversationId: string,
    content: string,
    createdAt: string
}

export interface ConversationStore {
    isLoading: boolean,
    conversations: Conversation[],
    columns: TableColumn[]
}

export interface ConversationTableData {
    id: string,
    content: string,
    createdAt: string
}