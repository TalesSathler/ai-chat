<script setup lang="ts">
import { useChatStore } from '@/stores/chat.store';
import { PlusOutlined, SendOutlined, CloseSquareOutlined, AudioOutlined, AudioMutedOutlined, UserOutlined, MessageOutlined, CopyOutlined, ArrowLeftOutlined, SoundOutlined } from '@ant-design/icons-vue';
import MarkdownIt from 'markdown-it';
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { Prompt, Tokens } from '@/interfaces/chat.interface';
import router from '@/router';
import { v4 as uuidv4 } from "uuid";
import { formatDate } from '@/utils/date-formater';
import { env } from '@/config/env';

const props = defineProps<{
  id: string
}>()

const store = useChatStore();

const modelOptions = [
  { value: 'llama3.2:3b-instruct-q5_K_M', label: 'llama3.2:3b-instruct' },
  { value: 'qwen2.5:7b-instruct-q4_K_M', label: 'qwen2.5:7b-instruct' },
  { value: 'gemma2:9b', label: 'gemma2:9b' },
]

const promptOptions = [
  { value: Prompt.ENGLISH_KIND, label: 'English teacher' },
  { value: Prompt.FRENCH_TEACHER, label: 'French teacher' },
  { value: Prompt.GENERAL, label: 'General' },
]

const ttsOptions = [
  { value: 'default', label: 'Default' },
  { value: 'piper', label: 'Piper' },
]

const speedOptions = [
  { value: 'fast', label: 'Fast' },
  { value: 'normal', label: 'Normal' },
  { value: 'slow', label: 'Slow' },
]

onMounted(() => {
  if (props.id) {
    store.uuid = props.id;
    store.showChat();
    return;
  }

  generateNewChat();
});

onUnmounted(() => {
  store.$reset();
});

const generateNewChat = () => {
  store.$reset();

  store.uuid = uuidv4();
  router.push({ name: 'chat', params: { id: store.uuid } });
};

const onEnter = async (e: KeyboardEvent) => {
  if (!e.shiftKey) {
    e.preventDefault();
    submit();
  }
};

const stop = (resetQueue = true) => {
  stopAllAudio(resetQueue);
  store.stopStream();
}

const md = new MarkdownIt({
  breaks: true,
  linkify: true,
  html: true,
});

const renderMarkdown = (text: string): string => {
  if (!text) {
    return '';
  }
  return md.render(text)
};

const chat = ref<any>(null);

const scrollToBottom = () => {
  if (!chat.value || !chat.value?.$el) {
    return;
  }

  setTimeout(() => {
    chat.value.$el.scrollTo({
      top: chat.value.$el.scrollHeight,
      behavior: 'smooth'
    });
  }, 100);
}

const recordAudio = async () => {
  store.handleRecordAudio();

  if (store.isRecording) {
    startRecording();
    return;
  }

  await stopRecording();
}

let mediaRecorder: MediaRecorder | null = null;
let chunks: any[] = [];
let stream: MediaStream | null;

const startRecording = async () => {
  try {
    stopAllAudio();

    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    chunks = [];

    // Event triggered when data is available
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    // Event triggered when recording stops
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'audio/webm' });
      stream?.getTracks()?.forEach(track => track.stop());

      store.submitAudio(blob);
      scrollToBottom();
      store.prepareToNextAudio();
    };

    mediaRecorder.start();
    store.isRecording = true;
  } catch (err) {
    console.error("Error accessing microphone:", err);
  }
};

const stopRecording = async () => {
  if (mediaRecorder) {
    mediaRecorder.onstop = null;
    mediaRecorder.ondataavailable = null;

    stream?.getTracks()?.forEach(track => track.stop());
    stream = null;

    mediaRecorder = null;
    store.isRecording = false;
  }
};

const saveRecording = async () => {
  if (mediaRecorder) {
    mediaRecorder.stop();
  }
};

const submit = async () => {
  if (store.isRecording) {
    unlockAudio();
    saveRecording();

    stopAllAudio();
    return;
  }

  stopAllAudio();

  store.submitMessage();
  scrollToBottom();
}

const currentAudio = ref<HTMLAudioElement | null>(null);
let audioUnlocked = false;

const unlockAudio = async () => {
  if (audioUnlocked) {
    return;
  }

  const audio = new Audio();
  audio.muted = true;

  try {
    await audio.play();
    audioUnlocked = true;
  } catch { }
}

const createAudio = (textToSpeak: string) => {
  const audio = new Audio(
    `${env.apiBaseUrl}/chat/voice-generate-${store.form.tts}?message=${encodeURIComponent(textToSpeak)}&speed=${store.form.speed}`
  );

  audio.crossOrigin = 'anonymous';
  audio.load();
  return audio;
}

const setAudioToQueue = (sentence: string) => {
  const audio = createAudio(sentence.trim());
  store.audio.queue.push(audio);
}

watch(() => {
  const aiMessages = store.messages.filter(m => m.role === 'assistant');
  return aiMessages.length > 0
    ? aiMessages[aiMessages.length - 1]?.text
    : null;
}, (value) => {
  if (!value || store.audio.stop) {
    return;
  }

  const parts = store.handleBuffer(value);
  let size = parts?.length || 0;

  while (size > 1) {
    const sentence = parts.shift();
    if (sentence && sentence.trim().length > 1) {
      setAudioToQueue(sentence);
    }

    size = parts?.length || 0;
  }

  store.audio.buffer = parts[0] || "";

  if (value.length < 300) {
    scrollToBottom();
  }
}, { deep: true, flush: 'sync' });

const playAudio = async () => {
  if (store.isAudioProcessing) {
    return;
  }

  if (currentAudio.value) {
    currentAudio.value.pause();
  }

  currentAudio.value = store.audio.queue[store.audio.sessionId] || null;
  if (!currentAudio.value) {
    return;
  }

  store.isAudioProcessing = true;

  try {
    await currentAudio.value.play();

    currentAudio.value.onended = () => {
      store.isAudioProcessing = false;
      store.audio.sessionId++;
      playAudio();
    };
  } catch (error) {
    store.isAudioProcessing = false;
    store.audio.sessionId++;
    playAudio();
  }
}

watch(() => store.audio.queue, () => playAudio(), { deep: true, flush: 'sync' });

watch(() => store.isLoading, (loading) => {
  if (loading) {
    return;
  }

  const lastSentence = store.audio.buffer.split(/(?<=[.!?:])\s/)?.at(-1) || null;
  if (lastSentence) {
    setAudioToQueue(lastSentence);
  }

  playAudio();
});

const stopAllAudio = (resetQueue = true) => {
  if (currentAudio.value) {
    currentAudio.value.onended = null;
    currentAudio.value.pause();
  }

  store.resetAudio();

  if (resetQueue) {
    store.resetQueue();
  }

  currentAudio.value = null;
  store.audio.stop = true
};

const replayAudio = () => {
  stop(false);
  playAudio();
};


</script>

<template>
  <a-card title="Chat with Karen" class="chat-card">
    <template #extra>
      <a-space direction="horizontal" size="middle" class="w-100">
        <a-button type="default" @click="$router.push({ name: 'home' })">
          <ArrowLeftOutlined />
        </a-button>

        <a-button type="default" :disabled="store.isLoading" @click="generateNewChat">
          <PlusOutlined /> New
        </a-button>
      </a-space>
    </template>

    <a-list ref="chat" class="chat-messages">
      <div v-if="store.messages.length === 0" class="welcome-placeholder">
        <a-empty
          description="Start a conversation — choose a model and prompt persona, then type or record your message.">
          <template #image>
            <MessageOutlined style="font-size: 48px; color: #69c0ff;" />
          </template>
        </a-empty>
      </div>
      <a-list-item v-for="(item, index) in store.messages" :key="index" v-else>
        <a-typography style="width: 100%;" :align="item.role == 'user' ? 'end' : 'start'" copyable="true">

          <a-spin v-if="store.isLoading && index === store.messages.length - 1" />

          <a-avatar style="background-color: #69c0ff"
            v-if="item.role == 'user' && (!store.isLoading || index !== Object.keys(store.messages).length - 1)">
            <template #icon>
              <UserOutlined />
            </template>
          </a-avatar>

          <a-avatar :class="{ 'speaking-pulse': store.isAudioProcessing && index === store.messages.length - 1 }"
            v-if="item.role == 'assistant' && (!store.isLoading || index !== Object.keys(store.messages).length - 1)">
            <template #icon>
              <MessageOutlined />
            </template>
          </a-avatar>

          <a-typography-paragraph :copyable="!store.isLoading">
            <div v-html="renderMarkdown(item.text)" />

            <template #copyableIcon="{ }">
              <CopyOutlined key=" copy-icon" />
            </template>
            <template #copyableTooltip="{ copied }">
              <span v-if="!copied" key="copy-tooltip">Copy</span>
              <span v-else key="copied-tooltip">Copied!</span>
            </template>

            <div role="button" tabindex="0" class="ant-typography-copy" aria-label=""
              style="border: 0px; background: transparent; padding: 0px; line-height: inherit; display: inline-block;"
              v-if="!store.isLoading && item.role == 'assistant' && index === store.messages.length - 1 && store.audio.queue.length > 0"
              @click="replayAudio()">
              <SoundOutlined />
            </div>
          </a-typography-paragraph>

          <a-typography-text type="secondary" style="font-size: 11px">
            {{ formatDate(item.date) }}
          </a-typography-text>
        </a-typography>
      </a-list-item>
    </a-list>

    <a-form :model="store.form" name="basic" autocomplete="off" @finish="submit" @finishFailed="store.stopStream">
      <a-form-item :wrapper-col="{ span: 24 }" name="input"
        :rules="[{ required: !store.isRecording, message: 'Please enter a message' }]">
        <a-textarea v-model:value="store.form.input" placeholder="Ask something" auto-size @pressEnter="onEnter"
          :disabled="store.isRecording" />
      </a-form-item>

      <a-row :gutter="[16, 12]">
        <a-col :sm="24" :md="8" :lg="6" :xl="2">
          <a-select v-model:value="store.form.model" placeholder="Select a model" class="w-100">
            <a-select-option v-for="opt in modelOptions" :key="opt.value" :value="opt.value">{{ opt.label
            }}</a-select-option>
          </a-select>
        </a-col>

        <a-col :sm="24" :md="8" :lg="6" :xl="2">
          <a-select v-model:value="store.form.tokens" placeholder="Select tokens quantity" class="w-100">
            <a-select-option :value="Tokens.FAST">{{ Tokens.FAST }} (FAST)</a-select-option>
            <a-select-option :value="Tokens.BALANCED">{{ Tokens.BALANCED }} (BALANCED)</a-select-option>
            <a-select-option :value="Tokens.SLOW">{{ Tokens.SLOW }} (SLOW)</a-select-option>
          </a-select>
        </a-col>

        <a-col :sm="24" :md="8" :lg="6" :xl="2">
          <a-select v-model:value="store.form.prompt" placeholder="Select prompt" class="w-100">
            <a-select-option v-for="opt in promptOptions" :key="opt.value" :value="opt.value">{{ opt.label
            }}</a-select-option>
          </a-select>
        </a-col>

        <a-col :sm="24" :md="8" :lg="6" :xl="2">
          <a-select v-model:value="store.form.tts" placeholder="TTS" class="w-100">
            <a-select-option v-for="opt in ttsOptions" :key="opt.value" :value="opt.value">{{ opt.label
            }}</a-select-option>
          </a-select>
        </a-col>

        <a-col :sm="24" :md="8" :lg="6" :xl="2">
          <a-select v-model:value="store.form.speed" placeholder="Speed" class="w-100">
            <a-select-option v-for="opt in speedOptions" :key="opt.value" :value="opt.value">{{ opt.label
            }}</a-select-option>
          </a-select>
        </a-col>

        <a-col :sm="24" :md="8" :lg="6" :xl="3" align="right" style="width: 100%">
          <a-space direction="horizontal" :size="[20, 20]">
            <a-button @click="recordAudio" shape="circle" :primary="store.isRecording"
              :class="{ 'recording-pulse-primary': store.isRecording }" v-if="!store.isLoading">
              <AudioOutlined v-if="!store.isRecording" />
              <AudioMutedOutlined v-if="store.isRecording" />
            </a-button>

            <a-button type="dashed" danger v-if="store.isLoading" @click="stop">
              <CloseSquareOutlined /> Stop
            </a-button>

            <a-button type="primary" html-type="submit" v-if="!store.isLoading"
              :disabled="!store.form.input && !store.isRecording">
              <SendOutlined /> Send
            </a-button>
          </a-space>
        </a-col>
      </a-row>
    </a-form>
  </a-card>
</template>

<style scoped>
.chat-card {
  height: 81vh;
  display: flex;
  flex-direction: column;
}

.chat-card :deep(.ant-card-body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.chat-messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 12px 24px;
  margin-bottom: 16px;
  background: #fafafa;
}

.chat-messages :deep(.ant-list-item) {
  padding: 12px 0;
  border-block-end: none !important;
}

@media (max-width: 768px) {
  .chat-card {
    height: calc(100vh - 110px);
  }

  .chat-card :deep(.ant-card-head-title) {
    font-size: 14px;
  }

  .chat-messages {
    padding: 8px 12px;
    margin-bottom: 12px;
  }
}

@media (max-width: 576px) {
  .chat-card {
    height: calc(100vh - 100px);
  }

  .chat-card :deep(.ant-card-body) {
    padding: 12px;
  }

  .chat-messages {
    padding: 6px 8px;
    margin-bottom: 8px;
  }
}
</style>