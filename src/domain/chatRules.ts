import type { ProfileId } from '../config/profiles';

export const MAX_VISIBLE_CHAT_TOASTS = 2;
export const MAX_CHAT_BODY_LENGTH = 240;
export const MAX_CHAT_HISTORY = 80;

export interface ChatMessageLike {
  id: string;
  senderId: ProfileId;
  senderName: string;
  senderCharacter: string;
  body: string;
  createdAt: string;
}

export function sanitizeChatBody(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, MAX_CHAT_BODY_LENGTH);
}

/**
 * Enforces the user rule: at most 2 chat notifications appear simultaneously on screen,
 * dropping the oldest chat notification first while keeping non-chat (order/system) toasts intact.
 */
export function appendChatToastBounded<T extends { tone: string }>(
  existing: readonly T[],
  nextToast: T,
  maxChatToasts = MAX_VISIBLE_CHAT_TOASTS,
): T[] {
  if (nextToast.tone !== 'chat') {
    return [...existing.slice(-3), nextToast];
  }

  const chatToasts = existing.filter((t) => t.tone === 'chat');
  const otherToasts = existing.filter((t) => t.tone !== 'chat');
  const trimmedChat = [...chatToasts, nextToast].slice(-Math.max(1, maxChatToasts));
  return [...otherToasts.slice(-2), ...trimmedChat];
}

export function dedupeChatMessages<T extends { id: string; createdAt: string }>(
  existing: readonly T[],
  incoming: T,
  limit = MAX_CHAT_HISTORY,
): { messages: T[]; inserted: boolean } {
  if (existing.some((m) => m.id === incoming.id)) {
    return { messages: [...existing], inserted: false };
  }
  const merged = [...existing, incoming].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  return {
    messages: merged.slice(-limit),
    inserted: true,
  };
}
