import React, {useRef, useState} from 'react';
import {ImagePlus, Trash2, Warehouse} from 'lucide-react';
import {GalleryRecordItem} from '../types';
import {compressImageFileToDataUrl} from '../utils/format';

interface GallerySectionProps {
  items: GalleryRecordItem[];
  isAdminUnlocked: boolean;
  onAddItem: (newItem: GalleryRecordItem) => void;
  onDeleteItem: (id: string) => void;
  onShowToast: (message: string) => void;
}

export const GallerySection: React.FC<GallerySectionProps> = ({
  items,
  isAdminUnlocked,
  onAddItem,
  onDeleteItem,
  onShowToast,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [captionInput, setCaptionInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [brokenImageIds, setBrokenImageIds] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (errorMsg) setErrorMsg('');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCaption = captionInput.trim();
    if (!selectedFile || !trimmedCaption) {
      setErrorMsg('사진 파일과 현장 실적 문구를 모두 입력해 주세요.');
      return;
    }

    setIsProcessing(true);
    setErrorMsg('');
    try {
      const dataUrl = await compressImageFileToDataUrl(selectedFile);
      onAddItem({
        id: `gallery-${Date.now()}`,
        imageUrl: dataUrl,
        caption: trimmedCaption,
      });
      setSelectedFile(null);
      setCaptionInput('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      onShowToast('현장 실적 사진이 갤러리에 등록되었습니다.');
    } catch {
      setErrorMsg('이미지 처리 중 오류가 발생했습니다. 다른 사진을 선택해 주세요.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <section id="gallery" className="scroll-mt-20 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
            주요 현장 매입·수거 실적
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-sm">
            공장·건설현장 배출 스크랩의 신속한 배차, 정확한 계량 및 현장 수거 실적을 확인하세요.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const isBroken = brokenImageIds[item.id];
            return (
              <article
                key={item.id}
                className="group relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0F172A]/5">
                  {!isBroken ? (
                    <img
                      src={item.imageUrl}
                      alt={item.caption}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImageIds((prev) => ({...prev, [item.id]: true}))
                      }
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#F8FAFC] p-4 text-center text-[#64748B]">
                      <Warehouse className="h-8 w-8 text-[#475569]" aria-hidden="true" />
                      <span className="text-xs font-medium">{item.caption}</span>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/40 to-transparent" />

                  <div className="absolute inset-x-3 bottom-3">
                    <div className="inline-block max-w-full rounded-lg bg-[#0F172A]/90 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs sm:text-sm">
                      {item.caption}
                    </div>
                  </div>

                  {isAdminUnlocked && (
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="absolute right-2.5 top-2.5 inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-[#0F172A]/85 px-2.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
                      aria-label={`${item.caption} 삭제`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {isAdminUnlocked && (
          <form
            onSubmit={handleRegister}
            className="mt-6 rounded-xl border border-[#1E3A8A]/30 bg-[#F8FAFC] p-4 sm:p-6"
          >
            <h3 className="text-base font-bold text-[#0F172A]">
              앱 제공자 전용 실적 등록 패널
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              현장 사진과 수거 완료 문구를 입력하면 갤러리 맨 앞에 추가되며 현재 브라우저에 저장됩니다.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-4">
                <label
                  htmlFor="gallery-file-input"
                  className="mb-1.5 block text-xs font-semibold text-[#475569]"
                >
                  ① 이미지 파일 선택
                </label>
                <input
                  ref={fileInputRef}
                  id="gallery-file-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#475569] file:mr-3 file:rounded-md file:border-0 file:bg-[#0F172A] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#1E3A8A]"
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="gallery-caption-input"
                  className="mb-1.5 block text-xs font-semibold text-[#475569]"
                >
                  ② 실적 문구 입력
                </label>
                <input
                  id="gallery-caption-input"
                  type="text"
                  value={captionInput}
                  onChange={(e) => {
                    setCaptionInput(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="예: OO현장 OO스크랩 수량 수거 완료"
                  className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isProcessing ? '등록 중...' : '갤러리에 등록'}</span>
                </button>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {errorMsg}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
};
