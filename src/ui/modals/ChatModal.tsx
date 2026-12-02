import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { CHARACTERS } from '../../config/characters';
import type { ProfileId } from '../../config/profiles';
import { kitchenAudio } from '../../domain/audio';
import { MAX_CHAT_BODY_LENGTH, sanitizeChatBody } from '../../domain/chatRules';
import { getTranslations } from '../../i18n/translations';
import { sendChatMessage } from '../../services/supabase/homeRepository';
import { useGameStore } from '../../store/useGameStore';
import { useLanguageStore } from '../../store/useLanguageStore';
import { ModalDialog } from '../common/ModalDialog';

interface ChatModalProps {
  profileId: ProfileId;
}

function formatChatTime(iso: string): string {
  const dt = new Date(iso);
  if (!Number.isFinite(dt.getTime())) return '';
  return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatModal({ profileId }: ChatModalProps) {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const chatMessages = useGameStore((s) => s.chatMessages);
  const markChatRead = useGameStore((s) => s.markChatRead);

  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const open = activeOverlay === 'chat';

  useEffect(() => {
    if (!open) return;
    markChatRead();
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, chatMessages.length, markChatRead]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeChatBody(draft);
    if (!clean || sending) return;
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();
    setSending(true);
    try {
      const res = await sendChatMessage(profileId, clean);
      if (res.ok) {
        setDraft('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      title={t.chatTitle}
      subtitle={t.chatSubtitle}
      icon="💬"
      onClose={() => setActiveOverlay(null)}
    >
      <div className="flex flex-col gap-3">
        <div className="ui-card-muted flex max-h-[38dvh] min-h-[150px] flex-col gap-2 overflow-y-auto rounded-2xl p-3">
          {chatMessages.length === 0 ? (
            <div className="my-auto text-center text-xs font-semibold text-stone-500 dark:text-stone-400">
              {t.chatEmptyHint}
            </div>
          ) : (
            chatMessages.map((msg) => {
              const isMe = msg.senderId === profileId;
              const charEmoji = CHARACTERS[msg.senderCharacter]?.emoji ?? '💬';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs shadow-sm ${
                      isMe
                        ? 'rounded-br-sm bg-sky-600 text-white'
                        : 'ui-card rounded-bl-sm border border-stone-200/80 dark:border-stone-700/80'
                    }`}
                  >
                    <div
                      className={`mb-0.5 flex items-center gap-1.5 text-[10px] font-bold ${
                        isMe ? 'text-sky-100' : 'text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      <span aria-hidden="true">{charEmoji}</span>
                      <span>{msg.senderName}</span>
                      <span className="opacity-75">· {formatChatTime(msg.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-[13px] font-medium leading-snug">
                      {msg.body}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            maxLength={MAX_CHAT_BODY_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t.chatPlaceholder}
            aria-label={t.chatPlaceholder}
            className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium text-stone-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/25 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          />
          <button
            type="submit"
            disabled={sending || !sanitizeChatBody(draft)}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{t.chatSendBtn}</span>
          </button>
        </form>
      </div>
    </ModalDialog>
  );
}
