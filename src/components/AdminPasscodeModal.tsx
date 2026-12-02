import React, {useEffect, useRef, useState} from 'react';
import {Lock, X} from 'lucide-react';

interface AdminPasscodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  expectedPasscode: string;
  onUnlockSuccess: () => void;
}

export const AdminPasscodeModal: React.FC<AdminPasscodeModalProps> = ({
  isOpen,
  onClose,
  expectedPasscode,
  onUnlockSuccess,
}) => {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPasscodeInput('');
      setErrorMessage('');
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.trim() === expectedPasscode) {
      setErrorMessage('');
      setPasscodeInput('');
      onUnlockSuccess();
      onClose();
    } else {
      setErrorMessage('관리자 확인 코드가 일치하지 않습니다. 단가 수정은 앱 제공자만 가능합니다.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 px-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-[#CBD5E1] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A]">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 id="admin-modal-title" className="text-base font-bold text-[#0F172A]">
                앱 제공자 관리자 확인
              </h3>
              <p className="text-xs text-[#64748B]">
                단가 및 작업 실적 관리를 위해 확인 코드를 입력하세요.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A8A]"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-passcode-input"
              className="block text-xs font-semibold text-[#475569] mb-1.5"
            >
              관리자 확인 코드
            </label>
            <input
              ref={inputRef}
              id="admin-passcode-input"
              type="password"
              value={passcodeInput}
              onChange={(e) => {
                setPasscodeInput(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="확인 코드를 입력해 주세요"
              className="w-full min-h-[44px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
            />
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 leading-relaxed"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
            >
              확인
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
