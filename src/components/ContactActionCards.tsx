import React, {useEffect, useState} from 'react';
import {Check, Copy, MessageSquare, Pencil, Phone, X} from 'lucide-react';

interface ContactActionCardsProps {
  callPhone: string;
  smsPhone: string;
  sameAsCallPhone: boolean;
  quoteSummaryText: string;
  hasQuoteSummary: boolean;
  isAdmin: boolean;
  onSavePhoneNumbers: (next: {
    callPhone: string;
    smsPhone: string;
    sameAsCall: boolean;
  }) => void;
  onShowToast: (message: string) => void;
}

function getIsDesktopOrTablet(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(min-width: 768px)').matches;
}

function extractDigits(value: string): string {
  return value.replace(/[^0-9]/g, '');
}

export const ContactActionCards: React.FC<ContactActionCardsProps> = ({
  callPhone,
  smsPhone,
  sameAsCallPhone,
  quoteSummaryText,
  hasQuoteSummary,
  isAdmin,
  onSavePhoneNumbers,
  onShowToast,
}) => {
  const [isDesktopOrTablet, setIsDesktopOrTablet] = useState<boolean>(getIsDesktopOrTablet);
  const [flippedCards, setFlippedCards] = useState<{call: boolean; sms: boolean}>({
    call: false,
    sms: false,
  });
  const [copiedCard, setCopiedCard] = useState<'call' | 'sms' | null>(null);

  // 관리자 번호 수정 모달 상태
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [draftCallPhone, setDraftCallPhone] = useState<string>(callPhone);
  const [draftSmsPhone, setDraftSmsPhone] = useState<string>(smsPhone);
  const [draftSameAsCall, setDraftSameAsCall] = useState<boolean>(sameAsCallPhone);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const handleResize = () => {
      const matches = mediaQuery.matches;
      setIsDesktopOrTablet(matches);
      if (!matches) {
        setFlippedCards({call: false, sms: false});
      }
    };
    handleResize();
    mediaQuery.addEventListener('change', handleResize);
    return () => mediaQuery.removeEventListener('change', handleResize);
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setIsEditModalOpen(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isEditModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsEditModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditModalOpen]);

  const openEditModal = () => {
    setDraftCallPhone(callPhone);
    setDraftSmsPhone(sameAsCallPhone ? callPhone : smsPhone);
    setDraftSameAsCall(sameAsCallPhone);
    setIsEditModalOpen(true);
  };

  const handleSaveNumbers = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePhoneNumbers({
      callPhone: draftCallPhone,
      smsPhone: draftSameAsCall ? draftCallPhone : draftSmsPhone,
      sameAsCall: draftSameAsCall,
    });
    setIsEditModalOpen(false);
  };

  const handleCopyPhone = async (
    e: React.MouseEvent,
    cardKey: 'call' | 'sms',
    phoneText: string
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(phoneText);
      onShowToast('번호가 복사되었습니다');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = phoneText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
        onShowToast('번호가 복사되었습니다');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setCopiedCard(cardKey);
    window.setTimeout(() => {
      setCopiedCard((prev) => (prev === cardKey ? null : prev));
    }, 1500);
  };

  const callDigits = extractDigits(callPhone);
  const smsDigits = extractDigits(smsPhone);
  const callHref = `tel:${callDigits || callPhone}`;
  const smsTarget = smsDigits || smsPhone;
  const smsHref = hasQuoteSummary
    ? `sms:${smsTarget}?body=${encodeURIComponent(quoteSummaryText)}`
    : `sms:${smsTarget}`;

  const renderFlipCard = (
    cardKey: 'call' | 'sms',
    label: string,
    phoneText: string,
    icon: React.ReactNode
  ) => {
    const isFlipped = flippedCards[cardKey];
    const isCopied = copiedCard === cardKey;

    return (
      <div className="perspective-1000 h-[54px] w-full">
        <div
          className={`preserve-3d relative h-full w-full transition-transform duration-500 ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* 앞면 */}
          <button
            type="button"
            onClick={() =>
              setFlippedCards((prev) => ({...prev, [cardKey]: true}))
            }
            aria-label={`${label} 번호 확인`}
            className={`backface-hidden absolute inset-0 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#1e293b] transition-colors hover:border-[#1e293b] hover:bg-slate-50 whitespace-nowrap sm:text-sm ${
              isFlipped ? 'pointer-events-none' : ''
            }`}
          >
            {icon}
            <span>{label}</span>
          </button>

          {/* 뒷면 */}
          <div
            role="button"
            tabIndex={isFlipped ? 0 : -1}
            aria-label={`${label} 번호 ${phoneText} (클릭하면 앞면으로 돌아갑니다)`}
            onClick={() =>
              setFlippedCards((prev) => ({...prev, [cardKey]: false}))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlippedCards((prev) => ({...prev, [cardKey]: false}));
              }
            }}
            className={`backface-hidden rotate-y-180 absolute inset-0 flex min-h-[54px] w-full cursor-pointer items-center justify-center rounded-xl border border-[#1e293b] bg-[#1e293b] px-11 text-white ${
              !isFlipped ? 'pointer-events-none' : ''
            }`}
          >
            <span
              title={phoneText}
              className="w-full truncate text-center font-mono-num text-xs font-bold tracking-tight tabular-nums sm:text-sm"
            >
              {phoneText}
            </span>
            <button
              type="button"
              onClick={(e) => handleCopyPhone(e, cardKey, phoneText)}
              aria-label={`${label} 번호 복사`}
              className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              {isCopied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2">
      {isAdmin && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={openEditModal}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#1E3A8A]/40 bg-white px-2.5 text-xs font-semibold text-[#1E3A8A] transition-colors hover:bg-[#1E3A8A] hover:text-white"
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            <span>번호 수정</span>
          </button>
        </div>
      )}

      {isDesktopOrTablet ? (
        <div className="grid grid-cols-2 gap-3">
          {renderFlipCard(
            'call',
            '전화 상담 연결',
            callPhone,
            <Phone className="h-4 w-4 shrink-0 text-[#1e293b]" aria-hidden="true" />
          )}
          {renderFlipCard(
            'sms',
            '문자 보내기',
            smsPhone,
            <MessageSquare className="h-4 w-4 shrink-0 text-[#1e293b]" aria-hidden="true" />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <a
            href={callHref}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#1e293b] transition-colors hover:border-[#1e293b] hover:bg-slate-50 whitespace-nowrap"
          >
            <Phone className="h-4 w-4 shrink-0 text-[#1e293b]" aria-hidden="true" />
            <span>전화 상담 연결</span>
          </a>

          <a
            href={smsHref}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#1e293b] transition-colors hover:border-[#1e293b] hover:bg-slate-50 whitespace-nowrap"
          >
            <MessageSquare className="h-4 w-4 shrink-0 text-[#1e293b]" aria-hidden="true" />
            <span>문자 보내기</span>
          </a>
        </div>
      )}

      {isAdmin && isEditModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="phone-edit-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditModalOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-xl border border-[#CBD5E1] bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="phone-edit-modal-title"
                  className="text-base font-bold text-[#0F172A]"
                >
                  상담 전화·문자 번호 수정
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  저장 시 카드 뒷면, 모바일 연결 및 푸터 연락처에 즉시 반영됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                aria-label="번호 수정 창 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNumbers} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="admin-call-phone-input"
                  className="mb-1.5 block text-xs font-semibold text-[#475569]"
                >
                  전화 상담 번호
                </label>
                <input
                  id="admin-call-phone-input"
                  type="text"
                  value={draftCallPhone}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDraftCallPhone(nextVal);
                    if (draftSameAsCall) {
                      setDraftSmsPhone(nextVal);
                    }
                  }}
                  placeholder="예: 010-1234-5678"
                  className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-sms-phone-input"
                    className="text-xs font-semibold text-[#475569]"
                  >
                    문자 수신 번호
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#475569]">
                    <input
                      type="checkbox"
                      checked={draftSameAsCall}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setDraftSameAsCall(checked);
                        if (checked) {
                          setDraftSmsPhone(draftCallPhone);
                        }
                      }}
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#1E3A8A]"
                    />
                    <span>전화 상담 번호와 동일하게 사용</span>
                  </label>
                </div>
                <input
                  id="admin-sms-phone-input"
                  type="text"
                  value={draftSameAsCall ? draftCallPhone : draftSmsPhone}
                  disabled={draftSameAsCall}
                  onChange={(e) => setDraftSmsPhone(e.target.value)}
                  placeholder="예: 010-1234-5678"
                  className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="min-h-[44px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E3A8A]"
                >
                  저장
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
