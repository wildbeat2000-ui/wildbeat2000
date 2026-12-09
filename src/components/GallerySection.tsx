import React, {useEffect, useRef, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  LayoutGrid,
  Pencil,
  Trash2,
  Warehouse,
  X,
} from 'lucide-react';
import {GalleryRecordItem} from '../types';
import {compressImageFileToDataUrl} from '../utils/format';

interface GallerySectionProps {
  items: GalleryRecordItem[];
  isAdminUnlocked: boolean;
  onAddItem: (newItem: GalleryRecordItem) => void;
  onUpdateItem: (updatedItem: GalleryRecordItem) => void;
  onDeleteItem: (id: string) => void;
  onShowToast: (message: string) => void;
}

function getInitialItemsPerPage(): number {
  if (typeof window === 'undefined') return 3;
  return window.matchMedia('(min-width: 768px)').matches ? 3 : 1;
}

export const GallerySection: React.FC<GallerySectionProps> = ({
  items,
  isAdminUnlocked,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onShowToast,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [captionInput, setCaptionInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [brokenImageIds, setBrokenImageIds] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 반응형 페이지네이션 (PC/태블릿: 3장 단위, 모바일: 1장 단위)
  const [itemsPerPage, setItemsPerPage] = useState<number>(getInitialItemsPerPage);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const touchStartXRef = useRef<number | null>(null);

  // 관리자 수정 모달 상태
  const [editingItem, setEditingItem] = useState<GalleryRecordItem | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState<string | null>(null);
  const [editErrorMsg, setEditErrorMsg] = useState('');
  const [isEditProcessing, setIsEditProcessing] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  // 관리자 삭제 확인 모달 상태
  const [deletingItem, setDeletingItem] = useState<GalleryRecordItem | null>(null);

  // 전체 보기 모달 상태
  const [isAllModalOpen, setIsAllModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const handleMediaChange = () => {
      setItemsPerPage(mediaQuery.matches ? 3 : 1);
    };
    handleMediaChange();
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages - 1);
  const startIndex = safePage * itemsPerPage;
  const visibleItems = items.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    if (currentPage !== safePage) {
      setCurrentPage(safePage);
    }
  }, [currentPage, safePage]);

  useEffect(() => {
    if (!isAdminUnlocked) {
      setEditingItem(null);
      setDeletingItem(null);
    }
  }, [isAdminUnlocked]);

  useEffect(() => {
    return () => {
      if (editPreviewUrl) {
        URL.revokeObjectURL(editPreviewUrl);
      }
    };
  }, [editPreviewUrl]);

  useEffect(() => {
    if (!editingItem && !deletingItem && !isAllModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!isEditProcessing) {
          setEditingItem(null);
          setEditFile(null);
          setEditPreviewUrl(null);
          setEditErrorMsg('');
        }
        setDeletingItem(null);
        setIsAllModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingItem, deletingItem, isEditProcessing, isAllModalOpen]);

  const isPrevDisabled = totalPages <= 1 || safePage <= 0;
  const isNextDisabled = totalPages <= 1 || safePage >= totalPages - 1;

  const handlePrevPage = () => {
    if (!isPrevDisabled) {
      setCurrentPage((prev) => Math.max(0, prev - 1));
    }
  };

  const handleNextPage = () => {
    if (!isNextDisabled) {
      setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || totalPages <= 1) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') return;
    const deltaX = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) < 40) return;
    if (deltaX > 0) {
      handleNextPage();
    } else {
      handlePrevPage();
    }
  };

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
      setCurrentPage(0);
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

  const openEditModal = (item: GalleryRecordItem) => {
    if (editPreviewUrl) {
      URL.revokeObjectURL(editPreviewUrl);
    }
    setEditingItem(item);
    setEditCaption(item.caption);
    setEditFile(null);
    setEditPreviewUrl(null);
    setEditErrorMsg('');
    if (editFileInputRef.current) {
      editFileInputRef.current.value = '';
    }
  };

  const closeEditModal = () => {
    if (isEditProcessing) return;
    if (editPreviewUrl) {
      URL.revokeObjectURL(editPreviewUrl);
    }
    setEditingItem(null);
    setEditFile(null);
    setEditPreviewUrl(null);
    setEditErrorMsg('');
  };

  const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (editPreviewUrl) {
      URL.revokeObjectURL(editPreviewUrl);
    }
    setEditFile(file);
    setEditPreviewUrl(file ? URL.createObjectURL(file) : null);
    if (editErrorMsg) setEditErrorMsg('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const trimmedCaption = editCaption.trim();
    if (!trimmedCaption) {
      setEditErrorMsg('현장 실적 문구를 입력해 주세요.');
      return;
    }

    setIsEditProcessing(true);
    setEditErrorMsg('');
    try {
      let nextImageUrl = editingItem.imageUrl;
      if (editFile) {
        nextImageUrl = await compressImageFileToDataUrl(editFile);
        setBrokenImageIds((prev) => {
          const next = {...prev};
          delete next[editingItem.id];
          return next;
        });
      }

      onUpdateItem({
        ...editingItem,
        imageUrl: nextImageUrl,
        caption: trimmedCaption,
      });

      if (editPreviewUrl) {
        URL.revokeObjectURL(editPreviewUrl);
      }
      setEditingItem(null);
      setEditFile(null);
      setEditPreviewUrl(null);
    } catch {
      setEditErrorMsg('이미지 처리 중 오류가 발생했습니다. 다른 사진을 선택해 주세요.');
    } finally {
      setIsEditProcessing(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    onDeleteItem(deletingItem.id);
    setDeletingItem(null);
  };

  return (
    <section id="gallery" className="scroll-mt-20 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
              주요 현장 매입·수거 실적
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-sm">
              공장·건설현장 배출 스크랩의 신속한 배차, 정확한 계량 및 현장 수거 실적을 확인하세요.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            <span className="mr-1 font-mono-num text-xs font-medium text-[#475569] tabular-nums">
              {items.length > 0 ? `${safePage + 1} / ${totalPages}` : '0 / 0'}
            </span>
            <button
              type="button"
              onClick={handlePrevPage}
              disabled={isPrevDisabled}
              aria-label="이전 실적 보기"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#475569] bg-[#0F172A] text-white transition-colors hover:border-[#1E3A8A] hover:bg-[#1E3A8A] disabled:cursor-not-allowed disabled:border-[#CBD5E1] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextPage}
              disabled={isNextDisabled}
              aria-label="다음 실적 보기"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#475569] bg-[#0F172A] text-white transition-colors hover:border-[#1E3A8A] hover:bg-[#1E3A8A] disabled:cursor-not-allowed disabled:border-[#CBD5E1] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsAllModalOpen(true)}
              disabled={items.length === 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#1E3A8A] transition-colors hover:border-[#1E3A8A] hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap sm:text-sm"
            >
              <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>전체 보기 ({items.length})</span>
            </button>
          </div>
        </div>

        {items.length > 0 ? (
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            {visibleItems.map((item) => {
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
                      <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg bg-[#0F172A]/85 px-2.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-[#1E3A8A] transition-colors"
                          aria-label={`${item.caption} 수정`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>수정</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingItem(item)}
                          className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg bg-[#0F172A]/85 px-2.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-red-700 transition-colors"
                          aria-label={`${item.caption} 삭제`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>삭제</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-[#64748B]">
            <Warehouse className="h-8 w-8 text-[#475569]" aria-hidden="true" />
            <p className="text-sm font-medium text-[#475569]">
              등록된 현장 수거 실적이 없습니다.
            </p>
          </div>
        )}

        {items.length > 0 && (
          <div
            className="mt-5 flex items-center justify-center gap-1"
            role="tablist"
            aria-label="현장 수거 실적 페이지"
          >
            {Array.from({length: totalPages}).map((_, idx) => {
              const isActive = idx === safePage;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${idx + 1}페이지 보기`}
                  onClick={() => setCurrentPage(idx)}
                  className="flex h-7 w-7 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#1E3A8A]"
                >
                  <span
                    className={`block h-2.5 w-2.5 rounded-full transition-colors ${
                      isActive
                        ? 'bg-[#1E3A8A]'
                        : 'bg-[#CBD5E1] hover:bg-[#64748B]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}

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

      {/* 관리자 전용 실적 카드 수정 모달 */}
      {isAdminUnlocked && editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-edit-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEditModal();
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-[#CBD5E1] bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="gallery-edit-modal-title"
                  className="text-base font-bold text-[#0F172A]"
                >
                  현장 실적 카드 수정
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  사진과 실적 문구를 수정할 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                disabled={isEditProcessing}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] disabled:opacity-50"
                aria-label="수정 창 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#F8FAFC]">
                <div className="relative aspect-[4/3] w-full bg-[#0F172A]/5">
                  <img
                    src={editPreviewUrl ?? editingItem.imageUrl}
                    alt={editCaption || editingItem.caption}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="gallery-edit-caption"
                  className="mb-1.5 block text-xs font-semibold text-[#475569]"
                >
                  ① 실적 문구 수정
                </label>
                <input
                  id="gallery-edit-caption"
                  type="text"
                  value={editCaption}
                  onChange={(e) => {
                    setEditCaption(e.target.value);
                    if (editErrorMsg) setEditErrorMsg('');
                  }}
                  placeholder="예: OO현장 OO스크랩 수량 수거 완료"
                  className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="gallery-edit-file"
                  className="mb-1.5 block text-xs font-semibold text-[#475569]"
                >
                  ② 사진 교체 (선택 사항)
                </label>
                <input
                  ref={editFileInputRef}
                  id="gallery-edit-file"
                  type="file"
                  accept="image/*"
                  onChange={handleEditFileChange}
                  className="block w-full min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#475569] file:mr-3 file:rounded-md file:border-0 file:bg-[#0F172A] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#1E3A8A]"
                />
                <p className="mt-1 text-[11px] text-[#64748B]">
                  새 사진을 선택하지 않으면 기존 사진이 그대로 유지됩니다.
                </p>
              </div>

              {editErrorMsg && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {editErrorMsg}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isEditProcessing}
                  className="min-h-[44px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isEditProcessing}
                  className="min-h-[44px] flex-1 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-60"
                >
                  {isEditProcessing ? '저장 중...' : '수정 완료'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 관리자 전용 실적 카드 삭제 확인 모달 */}
      {isAdminUnlocked && deletingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-delete-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeletingItem(null);
          }}
        >
          <div className="w-full max-w-sm rounded-xl border border-[#CBD5E1] bg-white p-5 shadow-xl sm:p-6">
            <h3
              id="gallery-delete-modal-title"
              className="text-base font-bold text-[#0F172A]"
            >
              실적 카드 삭제 확인
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#475569] sm:text-sm">
              아래 현장 실적 카드를 목록에서 삭제하시겠습니까? 삭제된 항목은 즉시 반영됩니다.
            </p>
            <div className="mt-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]">
              {deletingItem.caption}
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="min-h-[44px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[44px] flex-1 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
              >
                삭제
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 전체 보기 스크롤 모달 */}
      {isAllModalOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-all-modal-title"
          onClick={() => setIsAllModalOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#F8FAFC] px-5 py-4 sm:px-6">
              <div>
                <h3
                  id="gallery-all-modal-title"
                  className="text-base font-bold text-[#0F172A] sm:text-lg"
                >
                  주요 현장 매입·수거 실적 전체 보기 ({items.length}건)
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  등록된 모든 현장 수거 실적을 한눈에 확인하실 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAllModalOpen(false)}
                aria-label="전체 보기 닫기"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] transition-colors hover:bg-white hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#F8FAFC] p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => {
                  const isBroken = brokenImageIds[item.id];
                  return (
                    <article
                      key={item.id}
                      className="group relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-white"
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
                          <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg bg-[#0F172A]/85 px-2.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-[#1E3A8A] transition-colors"
                              aria-label={`${item.caption} 수정`}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>수정</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingItem(item)}
                              className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg bg-[#0F172A]/85 px-2.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-red-700 transition-colors"
                              aria-label={`${item.caption} 삭제`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>삭제</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
