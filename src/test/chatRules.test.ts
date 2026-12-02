import { describe, expect, it } from 'vitest';
import {
  MAX_CHAT_BODY_LENGTH,
  MAX_VISIBLE_CHAT_TOASTS,
  appendChatToastBounded,
  dedupeChatMessages,
  sanitizeChatBody,
} from '../domain/chatRules';

describe('chatRules', () => {
  it('enforces max 2 simultaneous chat notifications while preserving non-chat toasts', () => {
    let list: Array<{ id: number; tone: string; message: string }> = [
      { id: 1, tone: 'order', message: 'Yeni sipariş!' },
    ];
    list = appendChatToastBounded(list, { id: 2, tone: 'chat', message: 'Selam' });
    list = appendChatToastBounded(list, { id: 3, tone: 'chat', message: 'Nasılsın?' });
    list = appendChatToastBounded(list, { id: 4, tone: 'chat', message: 'Eve geldim' });

    const chatOnly = list.filter((x) => x.tone === 'chat');
    expect(chatOnly).toHaveLength(MAX_VISIBLE_CHAT_TOASTS);
    expect(chatOnly.map((x) => x.message)).toEqual(['Nasılsın?', 'Eve geldim']);
    expect(list.some((x) => x.tone === 'order')).toBe(true);
  });

  it('sanitizes whitespace and clamps length to 240 chars', () => {
    expect(sanitizeChatBody('   merhaba   dünya   ')).toBe('merhaba dünya');
    expect(sanitizeChatBody('a'.repeat(300))).toHaveLength(MAX_CHAT_BODY_LENGTH);
  });

  it('deduplicates chat messages by id and keeps chronological order', () => {
    const first = { id: 'm1', createdAt: '2026-12-02T10:00:00Z', body: '1' };
    const second = { id: 'm2', createdAt: '2026-12-02T10:01:00Z', body: '2' };
    const r1 = dedupeChatMessages([second], first);
    expect(r1.inserted).toBe(true);
    expect(r1.messages.map((m) => m.id)).toEqual(['m1', 'm2']);

    const r2 = dedupeChatMessages(r1.messages, first);
    expect(r2.inserted).toBe(false);
    expect(r2.messages).toHaveLength(2);
  });
});
