<script setup lang="ts">
import { useConversationStore } from '@/stores/conversation.store';
import { PlusOutlined, EyeOutlined, MessageOutlined } from '@ant-design/icons-vue';
import { onMounted, onUnmounted } from 'vue';
import { v4 as uuidv4 } from "uuid";
import { formatDate } from '@/utils/date-formater';

const store = useConversationStore();

onMounted(() => {
    store.showConversation();
});

onUnmounted(() => {
    store.$reset();
});
</script>

<template>
    <a-card title="Chat with Karen" class="home-card" :loading="store.isLoading">
        <template #extra>
            <a-button type="default" @click="$router.push({ name: 'chat', params: { id: uuidv4() } })">
                <PlusOutlined /> New
            </a-button>
        </template>

        <div v-if="store.getData.length === 0 && !store.isLoading" class="empty-state">
            <a-empty description="No conversations yet">
                <template #image>
                    <MessageOutlined style="font-size: 48px; color: #69c0ff;" />
                </template>
                <a-button type="primary" @click="$router.push({ name: 'chat', params: { id: uuidv4() } })">
                    <PlusOutlined /> Start your first chat
                </a-button>
            </a-empty>
        </div>

        <a-table v-if="store.getData.length > 0" class="ant-table-striped" size="middle"
            :dataSource="store.getData" :columns="store.columns" bordered>
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'action'">
                    <a-button type="default" @click="$router.push({ name: 'chat', params: { id: record.id } })">
                        <EyeOutlined />
                    </a-button>
                </template>

                <template v-if="column.key === 'createdAt'">
                    {{ formatDate(record.createdAt) }}
                </template>
            </template>
        </a-table>
    </a-card>
</template>

<style scoped>
.home-card {
    height: 81vh;
    display: flex;
    flex-direction: column;
}

.home-card :deep(.ant-card-body) {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
}

.home-card :deep(.ant-table-wrapper) {
    flex: 1;
    min-height: 0;
}

.home-card :deep(.ant-spin-nested-loading) {
    height: 100%;
}

.home-card :deep(.ant-spin-container) {
    height: 100%;
}

.empty-state {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
}

@media (max-width: 768px) {
    .home-card {
        height: calc(100vh - 110px);
    }

    .home-card :deep(.ant-card-head-title) {
        font-size: 14px;
    }
}

@media (max-width: 576px) {
    .home-card {
        height: calc(100vh - 100px);
    }

    .home-card :deep(.ant-card-body) {
        padding: 12px;
    }

    .home-card :deep(.ant-table) {
        font-size: 12px;
    }
}
</style>
