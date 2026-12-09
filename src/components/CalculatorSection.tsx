import React, {useState} from 'react';
import {Copy, Lock, Mail, MessageCircle, MessageSquare, Phone, RotateCcw} from 'lucide-react';
import {CompanyConfig, ScrapPriceItem} from '../types';
import {formatNumber} from '../utils/format';

interface CalculatorSectionProps {
  prices: ScrapPriceItem[];
  selectedItemId: string;
  onSelectItem: (id: string) => void;
  companyConfig: CompanyConfig;
  onShowToast: (message: string) => void;
}

export const CalculatorSection: React.FC<CalculatorSectionProps> = ({
  prices,
  selectedItemId,
  onSelectItem,
  companyConfig,
  onShowToast,
}) => {
  const [weightInput, setWeightInput] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');

  const selectedItem = prices.find((item) => item.id === selectedItemId) ?? prices[0];
  const numericWeight = weightInput ? Number(weightInput.replace(/[^0-9]/g, '')) : 0;
  const isValidQuantity = Boolean(selectedItem) && numericWeight >= 1;
  const isInquiryItem = Boolean(
    selectedItem && (selectedItem.isInquiry || selectedItem.pricePerKg <= 0)
  );
  const unitPrice = selectedItem && !selectedItem.isInquiry ? selectedItem.pricePerKg : 0;
  const totalAmount = isValidQuantity && !isInquiryItem ? unitPrice * numericWeight : 0;

  const formattedUnitPrice = formatNumber(unitPrice);
  const formattedWeight = formatNumber(numericWeight);
  const formattedTotal = formatNumber(totalAmount);

  const quoteSummaryText = `[T.M.C(보물금속) 견적 문의]
- 품목: ${selectedItem ? selectedItem.name : ''}
- 당사 공지 단가: ${isInquiryItem ? '별도 문의 품목' : `${formattedUnitPrice}원/kg`}
- 예상 수량: ${formattedWeight}kg
- 예상 매입액: ${isInquiryItem ? '별도 문의 품목 (유선/사진 상담)' : `${formattedTotal}원`}
* 현장 사진 첨부 문의드립니다.`;

  const handleWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
    setWeightInput(digitsOnly);
    if (validationError && Number(digitsOnly) >= 1) {
      setValidationError('');
    }
  };

  const handleQuickAdd = (amount: number) => {
    const next = numericWeight + amount;
    setWeightInput(String(next));
    if (validationError && next >= 1) {
      setValidationError('');
    }
  };

  const handleResetWeight = () => {
    setWeightInput('');
    setValidationError('');
  };

  const validateBeforeDispatch = (): boolean => {
    if (!selectedItem || numericWeight < 1) {
      setValidationError('먼저 품목과 예상 수량(kg)을 입력해 주세요.');
      return false;
    }
    setValidationError('');
    return true;
  };

  const handleCopyResult = async () => {
    if (!validateBeforeDispatch()) return;

    try {
      await navigator.clipboard.writeText(quoteSummaryText);
      onShowToast('견적 내용이 복사되었습니다.');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = quoteSummaryText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
        onShowToast('견적 내용이 복사되었습니다.');
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleProtectedDispatchClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!validateBeforeDispatch()) {
      e.preventDefault();
    }
  };

  const smsHref = `sms:${companyConfig.phone}?body=${encodeURIComponent(quoteSummaryText)}`;
  const mailSubject = `[T.M.C 견적문의] ${selectedItem ? selectedItem.name : ''} ${formattedWeight}kg`;
  const mailHref = `mailto:${companyConfig.email}?subject=${encodeURIComponent(
    mailSubject
  )}&body=${encodeURIComponent(quoteSummaryText)}`;

  return (
    <section id="calculator" className="scroll-mt-20 border-y border-[#CBD5E1]/70 bg-[#F8FAFC] py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
            예상 매입액 계산기
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-sm">
            품목과 수량(kg)을 입력하시면 당사 공지 확정 단가 기준으로 예상 매입 금액이 즉시 계산됩니다.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-5 sm:p-6 lg:col-span-7">
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="scrap-item-select"
                  className="mb-2 block text-sm font-semibold text-[#0F172A]"
                >
                  1. 매입 품목 선택
                </label>
                <select
                  id="scrap-item-select"
                  value={selectedItem?.id ?? ''}
                  onChange={(e) => {
                    onSelectItem(e.target.value);
                    setValidationError('');
                  }}
                  className="min-h-[48px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
                >
                  {prices.map((item) => (
                    <option key={item.id} value={item.id}>
                      [{item.category}] {item.name} —{' '}
                      {item.isInquiry || item.pricePerKg <= 0
                        ? '별도 문의 품목'
                        : `${formatNumber(item.pricePerKg)}원/kg`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-[#475569]">
                  적용 공지 단가 (수정 불가)
                </span>
                <div
                  aria-readonly="true"
                  className="flex min-h-[48px] items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#475569]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Lock className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                    <span className="truncate font-medium text-[#0F172A]">
                      적용 공지 단가:{' '}
                      <strong className="font-mono-num text-[#1E3A8A] tabular-nums">
                        {isInquiryItem ? '별도 문의 품목' : `${formattedUnitPrice}원/kg`}
                      </strong>
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-[#64748B]">
                    {isInquiryItem ? '(유선/사진 안내)' : '(당사 확정 기준)'}
                  </span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor="scrap-weight-input"
                    className="text-sm font-semibold text-[#0F172A]"
                  >
                    2. 예상 수량 (kg)
                  </label>
                  {numericWeight > 0 && (
                    <span className="font-mono-num text-xs font-medium text-[#64748B] tabular-nums">
                      입력 수량: {formattedWeight} kg
                    </span>
                  )}
                </div>

                <div className="relative">
                  <input
                    id="scrap-weight-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={weightInput}
                    onChange={handleWeightChange}
                    placeholder="예상 무게를 숫자(kg)로 입력"
                    className="min-h-[48px] w-full rounded-lg border border-[#CBD5E1] bg-white pl-4 pr-12 font-mono-num text-base font-semibold text-[#0F172A] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-[#64748B] focus:border-[#1E3A8A] focus:outline-none tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#64748B]">
                    kg
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {[100, 500, 1000].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => handleQuickAdd(amount)}
                      className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs font-semibold text-[#0F172A] hover:border-[#1E3A8A] hover:bg-white transition-colors whitespace-nowrap tabular-nums"
                    >
                      +{formatNumber(amount)}kg
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleResetWeight}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>초기화</span>
                  </button>
                </div>

                {!isValidQuantity && (
                  <p className="mt-2 text-xs font-medium text-[#64748B]">
                    수량(kg)을 1 이상 입력해 주세요.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-5 sm:p-6 lg:col-span-5">
            <div>
              <span className="text-xs font-semibold text-[#475569]">
                총 예상 매입 금액
              </span>
              <div className="mt-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 sm:p-5">
                {isInquiryItem ? (
                  <>
                    <div className="text-2xl font-bold tracking-tight text-[#1E3A8A] sm:text-3xl">
                      별도 문의 품목
                    </div>
                    <p className="mt-2 text-xs text-[#64748B] tabular-nums">
                      {selectedItem ? selectedItem.name : '-'} · 수량 {formattedWeight}kg (현장 사진·전화 문의 안내)
                    </p>
                  </>
                ) : (
                  <>
                    <div className="font-mono-num text-3xl font-bold tracking-tight text-[#1E3A8A] tabular-nums sm:text-4xl">
                      {formattedTotal}
                      <span className="ml-1 text-xl font-bold text-[#0F172A]">원</span>
                    </div>
                    <p className="mt-2 text-xs text-[#64748B] tabular-nums">
                      {selectedItem ? selectedItem.name : '-'} · {formattedUnitPrice}원/kg ×{' '}
                      {formattedWeight}kg
                    </p>
                  </>
                )}
              </div>

              {validationError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {validationError}
                </p>
              )}
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={handleCopyResult}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>계산 결과 복사하기</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:${companyConfig.phone}`}
                  className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap sm:text-sm"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
                  <span>전화 상담 연결</span>
                </a>

                <a
                  href={smsHref}
                  onClick={handleProtectedDispatchClick}
                  className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap sm:text-sm"
                >
                  <MessageSquare className="h-4 w-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
                  <span>문자 보내기</span>
                </a>

                <a
                  href={mailHref}
                  onClick={handleProtectedDispatchClick}
                  className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap sm:text-sm"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
                  <span>이메일 견적서 발송</span>
                </a>

                <a
                  href={companyConfig.kakaoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap sm:text-sm"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
                  <span>카카오톡 문의</span>
                </a>
              </div>

              <p className="pt-1 text-xs leading-relaxed text-[#64748B]">
                ※ 현장 사진은 이메일, 문자, 카카오톡 창이 열린 뒤 직접 첨부해 보내실 수 있습니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
