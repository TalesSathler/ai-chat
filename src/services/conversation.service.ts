import { env } from "@/config/env";

export const conversationService = {
    async fetch(): Promise<Response> {
        return await fetch(`${env.apiBaseUrl}/conversations`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
            },
        })
    },
}