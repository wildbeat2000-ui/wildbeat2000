import React, {useEffect, useState} from 'react';
import {Check, Lock, Plus, Trash2} from 'lucide-react';
import {ScrapCategory, ScrapPriceItem} from '../types';
import {formatNumber} from '../utils/format';

interface PriceTableSectionProps {
  prices: ScrapPriceItem[];
  selectedItemId: string;
  onSelectItem: (id: string) => void;
  isAdminUnlocked: boolean;
  onSavePrices: (updatedPrices: ScrapPriceItem[]) => void;
  onLockAdmin: () => void;
  onShowToast: (message: string) => void;
}

export const PriceTableSection: React.FC<PriceTableSectionProps> = ({
  prices,
  selectedItemId,
  onSelectItem,
  isAdminUnlocked,
  onSavePrices,
  onLockAdmin,
  onShowToast,
}) => {
  const [draftPrices, setDraftPrices] = useState<ScrapPriceItem[]>(prices);
  const [adminError, setAdminError] = useState('');

  useEffect(() => {
    setDraftPrices(prices);
    setAdminError('');
  }, [prices, isAdminUnlocked]);

  const handleDraftChange = (
    id: string,
    field: keyof ScrapPriceItem,
    value: string | number | boolean
  ) => {
    setDraftPrices((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'pricePerKg') {
          const numericVal = typeof value === 'number' ? value : Number(value);
          return {
            ...item,
            pricePerKg: Number.isNaN(numericVal) || numericVal < 0 ? 0 : Math.floor(numericVal),
            isExample: false,
          };
        }
        return {
          ...item,
          [field]: value,
          isExample: field === 'name' || field === 'note' ? false : item.isExample,
        };
      })
    );
  };

  const handleAddDraftRow = () => {
    const newItem: ScrapPriceItem = {
      id: `item-${Date.now()}`,
      category: '고철/비철',
      name: '',
      pricePerKg: 0,
      note: '',
      isExample: false,
    };
    setDraftPrices((prev) => [...prev, newItem]);
  };

  const handleDeleteDraftRow = (id: string) => {
    if (draftPrices.length <= 1) {
      setAdminError('최소 1개 이상의 취급 품목이 필요합니다.');
      return;
    }
    setAdminError('');
    setDraftPrices((prev) => prev.filter((item) => item.id !== id));
  };

  const handleApplyAndSave = () => {
    const hasEmptyName = draftPrices.some((item) => !item.name.trim());
    if (hasEmptyName) {
      setAdminError('모든 품목의 품목명을 입력해 주세요.');
      return;
    }
    setAdminError('');
    const sanitized = draftPrices.map((item) => ({
      ...item,
      name: item.name.trim(),
      note: item.note.trim() || '-',
      isExample: false,
    }));
    onSavePrices(sanitized);
    onShowToast('공지 단가 및 최종 공지 시각이 저장되었습니다.');
  };

  return (
    <section id="price-table" className="scroll-mt-20 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
              오늘의 매입 단가표 (당사 공지 기준)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-sm">
              ※ 본 단가표는 당사가 공지하는 당일 기준 매입 단가이며, 아래 견적 계산기는 본 단가표의 확정 단가로만 계산됩니다.
            </p>
          </div>
          <p className="text-xs font-medium text-[#64748B] shrink-0">
            품목 행을 클릭하면 계산기에 자동 선택됩니다
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] text-[11px] font-semibold text-[#475569] sm:text-sm">
                <th scope="col" className="w-[23%] px-2 py-3 whitespace-nowrap sm:w-[15%] sm:px-5">
                  구분
                </th>
                <th scope="col" className="w-[29%] px-2 py-3 sm:w-[35%] sm:px-5">
                  품목명
                </th>
                <th scope="col" className="w-[26%] px-2 py-3 text-right sm:w-[22%] sm:px-5">
                  공지 단가(원/kg)
                </th>
                <th scope="col" className="w-[22%] px-2 py-3 sm:w-[28%] sm:px-5">
                  비고
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]/70 text-[11px] sm:text-sm">
              {prices.map((item) => {
                const isSelected = item.id === selectedItemId;
                const priceDisplay =
                  item.isExample && item.pricePerKg === 0
                    ? '0원 (예시)'
                    : `${formatNumber(item.pricePerKg)}원`;

                return (
                  <tr
                    key={item.id}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectItem(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectItem(item.id);
                      }
                    }}
                    className={`cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1E3A8A] ${
                      isSelected
                        ? 'bg-[#1E3A8A]/[0.06] text-[#0F172A]'
                        : 'bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="px-2 py-3.5 align-middle font-medium text-[#475569] whitespace-nowrap sm:px-5">
                      {item.category}
                    </td>
                    <td className="px-2 py-3.5 align-middle font-semibold text-[#0F172A] sm:px-5">
                      <div className="flex items-center gap-1 break-words">
                        <span>{item.name}</span>
                        {isSelected && (
                          <Check
                            className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]"
                            aria-label="선택된 품목"
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-3.5 text-right align-middle font-mono-num font-bold text-[#1E3A8A] tabular-nums whitespace-nowrap sm:px-5">
                      {priceDisplay}
                    </td>
                    <td className="px-2 py-3.5 align-middle text-[#64748B] break-words sm:px-5">
                      {item.note}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {isAdminUnlocked && (
          <div className="mt-6 rounded-xl border border-[#1E3A8A]/30 bg-[#F8FAFC] p-4 sm:p-6">
            <div className="flex flex-col gap-3 border-b border-[#CBD5E1] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  앱 제공자 전용 단가 관리 패널
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  수정 후 '공지 단가 적용 및 저장'을 누르면 단가표·공지 시각·계산기에 즉시 반영됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={onLockAdmin}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>관리 모드 잠금</span>
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {draftPrices.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#CBD5E1] bg-white p-3 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-[#64748B] sm:hidden">
                      구분 ({idx + 1})
                    </label>
                    <select
                      value={item.category}
                      onChange={(e) =>
                        handleDraftChange(item.id, 'category', e.target.value as ScrapCategory)
                      }
                      aria-label={`품목 ${idx + 1} 구분`}
                      className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    >
                      <option value="고철/비철">고철/비철</option>
                      <option value="특수금속">특수금속</option>
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-[11px] font-semibold text-[#64748B] sm:hidden">
                      품목명
                    </label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => handleDraftChange(item.id, 'name', e.target.value)}
                      placeholder="품목명 입력"
                      aria-label={`품목 ${idx + 1} 이름`}
                      className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-[#64748B] sm:hidden">
                      단가 (원/kg)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={item.pricePerKg}
                      onChange={(e) =>
                        handleDraftChange(item.id, 'pricePerKg', Number(e.target.value))
                      }
                      placeholder="원/kg"
                      aria-label={`품목 ${idx + 1} 단가`}
                      className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-right font-mono-num text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-semibold text-[#64748B] sm:hidden">
                      비고
                    </label>
                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) => handleDraftChange(item.id, 'note', e.target.value)}
                      placeholder="비고 입력"
                      aria-label={`품목 ${idx + 1} 비고`}
                      className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => handleDeleteDraftRow(item.id)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#64748B] hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors"
                      aria-label={`${item.name || '품목'} 삭제`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {adminError && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {adminError}
              </p>
            )}

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handleAddDraftRow}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>새 품목 추가</span>
              </button>

              <button
                type="button"
                onClick={handleApplyAndSave}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0F172A] px-6 text-sm font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                공지 단가 적용 및 저장
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
