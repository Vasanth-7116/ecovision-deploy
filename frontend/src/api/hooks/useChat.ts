import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import type {
  ApiResponse,
  ChatMessage,
  ChatSession,
  PaginatedResponse,
  SendMessageRequest,
} from '@/types';

// ─── Query Keys ──────────────────────────────────────────────────────────────
export const chatKeys = {
  all: ['chat'] as const,
  sessions: () => [...chatKeys.all, 'sessions'] as const,
  messages: (sessionId: string) => [...chatKeys.all, 'messages', sessionId] as const,
};

// ─── useChatSessions ─────────────────────────────────────────────────────────
export function useChatSessions() {
  return useQuery({
    queryKey: chatKeys.sessions(),
    queryFn: () =>
      api
        .get<ApiResponse<PaginatedResponse<ChatSession>>>('/chat/sessions', { params: { limit: 50 } })
        .then((r) => r.data),
    staleTime: 1000 * 60 * 5,
  });
}

// ─── useChatMessages ─────────────────────────────────────────────────────────
export function useChatMessages(sessionId: string) {
  return useQuery({
    queryKey: chatKeys.messages(sessionId),
    queryFn: () =>
      api
        .get<ApiResponse<ChatMessage[]>>(`/chat/sessions/${sessionId}/messages`)
        .then((r) => r.data),
    enabled: Boolean(sessionId),
    staleTime: 1000 * 60,
    placeholderData: [],
  });
}

// ─── useCreateSession ────────────────────────────────────────────────────────
export function useCreateSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (title?: string) =>
      api
        .post<ApiResponse<ChatSession>>('/chat/sessions', { title: title ?? 'New Chat' })
        .then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chatKeys.sessions() });
    },
    onError: (err: { message: string }) => {
      toast.error(err.message ?? 'Failed to create chat session.');
    },
  });
}

// ─── useSendMessage ──────────────────────────────────────────────────────────
export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SendMessageRequest) =>
      api
        .post<ApiResponse<ChatMessage>>(`/chat/sessions/${data.sessionId}/messages`, data)
        .then((r) => r.data),
    onSuccess: (msg) => {
      if (msg.sessionId) {
        queryClient.invalidateQueries({ queryKey: chatKeys.messages(msg.sessionId) });
      }
      queryClient.invalidateQueries({ queryKey: chatKeys.sessions() });
    },
    onError: (err: { message: string }) => {
      toast.error(err.message ?? 'Failed to send message.');
    },
  });
}

// ─── useSSEStream ────────────────────────────────────────────────────────────
// Establishes a Server-Sent Events connection for streaming AI responses
interface SSEOptions {
  onChunk: (chunk: string) => void;
  onComplete: (fullText: string, sources?: unknown[]) => void;
  onError: (err: string) => void;
}

export function useSSEStream() {
  const { accessToken } = useAuthStore.getState();
  const eventSourceRef = useRef<EventSource | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  const startStream = (sessionId: string, message: string, options: SSEOptions) => {
    // Close any existing stream
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setIsStreaming(true);
    let accumulated = '';

    const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
    const url = new URL(`${BASE_URL}/chat/sessions/${sessionId}/stream`);
    url.searchParams.set('message', message);
    if (accessToken) url.searchParams.set('token', accessToken);

    const es = new EventSource(url.toString());
    eventSourceRef.current = es;

    es.addEventListener('chunk', (e: MessageEvent<string>) => {
      accumulated += e.data;
      options.onChunk(e.data);
    });

    es.addEventListener('done', (e: MessageEvent<string>) => {
      const payload = JSON.parse(e.data ?? '{}') as { sources?: unknown[] };
      options.onComplete(accumulated, payload.sources);
      setIsStreaming(false);
      es.close();
    });

    es.addEventListener('error', (e: MessageEvent<string>) => {
      const msg = e.data ?? 'Stream error occurred';
      options.onError(msg);
      setIsStreaming(false);
      es.close();
    });

    es.onerror = () => {
      options.onError('Connection lost. Please try again.');
      setIsStreaming(false);
      es.close();
    };
  };

  const stopStream = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setIsStreaming(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => stopStream();
  }, []);

  return { startStream, stopStream, isStreaming };
}
