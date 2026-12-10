import React, {useEffect, useState} from 'react';
import {Check, Copy, Phone} from 'lucide-react';

interface CallFlipButtonProps {
  callPhone: string;
  variant: 'hero' | 'sticky';
  onShowToast: (message: string) => void;
}

function getIsDesktopOrTablet(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(min-width: 768px)').matches;
}

function extractDigits(value: string): string {
  return value.replace(/[^0-9]/g, '');
}

export const CallFlipButton: React.FC<CallFlipButtonProps> = ({
  callPhone,
  variant,
  onShowToast,
}) => {
  const [isDesktopOrTablet, setIsDesktopOrTablet] = useState<boolean>(getIsDesktopOrTablet);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const handleResize = () => {
      const matches = mediaQuery.matches;
      setIsDesktopOrTablet(matches);
      if (!matches) {
        setIsFlipped(false);
      }
    };
    handleResize();
    mediaQuery.addEventListener('change', handleResize);
    return () => mediaQuery.removeEventListener('change', handleResize);
  }, []);

  const handleCopyPhone = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(callPhone);
      onShowToast('번호가 복사되었습니다');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = callPhone;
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
    setIsCopied(true);
    window.setTimeout(() => setIsCopied(false), 1500);
  };

  const digitsOnly = extractDigits(callPhone);
  const telHref = `tel:${digitsOnly || callPhone}`;

  const isHero = variant === 'hero';
  const containerClass = isHero
    ? 'perspective-1000 h-[48px] w-full sm:w-auto sm:min-w-[220px]'
    : 'perspective-1000 h-[44px] w-full';

  const frontStyleClass = isHero
    ? 'border border-gray-200 bg-[#F8FAFC] px-5 text-sm font-semibold text-[#1e293b] hover:border-[#1e293b] hover:bg-white'
    : 'bg-[#0F172A] px-3 text-xs font-semibold text-white hover:bg-[#1E3A8A] sm:text-sm';

  const backStyleClass = isHero
    ? 'border border-[#1e293b] bg-[#1e293b] px-11 text-white'
    : 'border border-[#475569] bg-[#334155] px-10 text-white';

  const copyBtnClass = isHero
    ? 'right-2 h-8 w-8 rounded-lg bg-white/15 text-white hover:bg-white/25'
    : 'right-2 h-7 w-7 rounded-lg bg-white/15 text-white hover:bg-white/25';

  if (!isDesktopOrTablet) {
    return (
      <a
        href={telHref}
        className={`flex items-center justify-center gap-2 rounded-xl transition-colors whitespace-nowrap ${
          isHero ? 'min-h-[48px] w-full' : 'min-h-[44px] w-full'
        } ${frontStyleClass}`}
      >
        <Phone
          className={`h-4 w-4 shrink-0 ${isHero ? 'text-[#1e293b]' : 'text-white'}`}
          aria-hidden="true"
        />
        <span>전화 상담 연결</span>
      </a>
    );
  }

  return (
    <div className={containerClass}>
      <div
        className={`preserve-3d relative h-full w-full transition-transform duration-500 ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* 앞면 */}
        <button
          type="button"
          onClick={() => setIsFlipped(true)}
          aria-label="전화 상담 연결 번호 확인"
          className={`backface-hidden absolute inset-0 flex h-full w-full items-center justify-center gap-2 rounded-xl transition-colors whitespace-nowrap ${frontStyleClass} ${
            isFlipped ? 'pointer-events-none' : ''
          }`}
        >
          <Phone
            className={`h-4 w-4 shrink-0 ${isHero ? 'text-[#1e293b]' : 'text-white'}`}
            aria-hidden="true"
          />
          <span>전화 상담 연결</span>
        </button>

        {/* 뒷면 */}
        <div
          role="button"
          tabIndex={isFlipped ? 0 : -1}
          aria-label={`상담 전화번호 ${callPhone} (클릭하면 앞면으로 돌아갑니다)`}
          onClick={() => setIsFlipped(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsFlipped(false);
            }
          }}
          className={`backface-hidden rotate-y-180 absolute inset-0 flex h-full w-full cursor-pointer items-center justify-center rounded-xl ${backStyleClass} ${
            !isFlipped ? 'pointer-events-none' : ''
          }`}
        >
          <span
            title={callPhone}
            className="w-full truncate text-center font-mono-num text-xs font-bold tracking-tight tabular-nums sm:text-sm"
          >
            {callPhone}
          </span>
          <button
            type="button"
            onClick={handleCopyPhone}
            aria-label="상담 전화번호 복사"
            className={`absolute top-1/2 inline-flex -translate-y-1/2 shrink-0 items-center justify-center transition-colors ${copyBtnClass}`}
          >
            {isCopied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
