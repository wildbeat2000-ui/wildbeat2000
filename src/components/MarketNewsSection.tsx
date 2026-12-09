import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {MarketNewsItem, NewsCategory} from '../types';

interface MarketNewsSectionProps {
  items: MarketNewsItem[];
  isAdminUnlocked: boolean;
  onAddItem: (newItem: MarketNewsItem) => void;
  onUpdateItem: (updatedItem: MarketNewsItem) => void;
  onDeleteItem: (id: string) => void;
  onShowToast: (message: string) => void;
}

const CATEGORIES = ['전체', '비철금속', '철스크랩', '글로벌 LME'] as const;
const NEWS_CATEGORIES: NewsCategory[] = ['비철금속', '철스크랩', '글로벌 LME'];
const VISIBLE_COUNT = 3;

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getBadgeStyle(category: NewsCategory): string {
  switch (category) {
    case '글로벌 LME':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case '비철금속':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case '철스크랩':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

export const MarketNewsSection: React.FC<MarketNewsSectionProps> = ({
  items,
  isAdminUnlocked,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onShowToast,
}) => {
  const [archiveCategory, setArchiveCategory] = useState<string>('전체');
  const [startIndex, setStartIndex] = useState<number>(0);
  const [isAllModalOpen, setIsAllModalOpen] = useState<boolean>(false);
  const [readingItem, setReadingItem] = useState<MarketNewsItem | null>(null);

  // 관리자 등록·수정 모달 상태
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [draftDate, setDraftDate] = useState<string>(getTodayDateString);
  const [draftCategory, setDraftCategory] = useState<NewsCategory>('글로벌 LME');
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftContent, setDraftContent] = useState<string>('');
  const [draftSource, setDraftSource] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  // 관리자 삭제 확인 모달 상태
  const [deletingItem, setDeletingItem] = useState<MarketNewsItem | null>(null);

  const archiveFilteredNews = useMemo(() => {
    if (archiveCategory === '전체') return items;
    return items.filter((item) => item.category === archiveCategory);
  }, [items, archiveCategory]);

  const maxStartIndex = Math.max(0, items.length - VISIBLE_COUNT);
  const safeStartIndex = Math.min(startIndex, maxStartIndex);

  useEffect(() => {
    if (startIndex !== safeStartIndex) {
      setStartIndex(safeStartIndex);
    }
  }, [startIndex, safeStartIndex]);

  useEffect(() => {
    if (!isAdminUnlocked) {
      setIsFormModalOpen(false);
      setEditingItemId(null);
      setDeletingItem(null);
      setFormError('');
    }
  }, [isAdminUnlocked]);

  useEffect(() => {
    if (!readingItem && !isAllModalOpen && !isFormModalOpen && !deletingItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setReadingItem(null);
        setIsAllModalOpen(false);
        setIsFormModalOpen(false);
        setDeletingItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [readingItem, isAllModalOpen, isFormModalOpen, deletingItem]);

  const visibleNews = items.slice(safeStartIndex, safeStartIndex + VISIBLE_COUNT);
  const canSlidePrev = safeStartIndex > 0;
  const canSlideNext = safeStartIndex + VISIBLE_COUNT < items.length;

  const handlePrev = () => {
    if (canSlidePrev) {
      setStartIndex((prev) => Math.max(0, prev - 1));
    }
  };

  const handleNext = () => {
    if (canSlideNext) {
      setStartIndex((prev) => Math.min(maxStartIndex, prev + 1));
    }
  };

  const openCreateModal = () => {
    setEditingItemId(null);
    setDraftDate(getTodayDateString());
    setDraftCategory('글로벌 LME');
    setDraftTitle('');
    setDraftContent('');
    setDraftSource('');
    setFormError('');
    setIsFormModalOpen(true);
  };

  const openEditModal = (item: MarketNewsItem) => {
    setEditingItemId(item.id);
    setDraftDate(item.date || getTodayDateString());
    setDraftCategory(item.category);
    setDraftTitle(item.title);
    setDraftContent(item.content);
    setDraftSource(item.source ?? '');
    setFormError('');
    setIsFormModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = draftTitle.trim();
    const trimmedContent = draftContent.trim();
    const resolvedDate = draftDate.trim() || getTodayDateString();
    const trimmedSource = draftSource.trim();

    if (!trimmedTitle || !trimmedContent) {
      setFormError('제목과 시황 브리핑 내용을 모두 입력해 주세요.');
      return;
    }

    if (editingItemId) {
      const updatedItem: MarketNewsItem = {
        id: editingItemId,
        date: resolvedDate,
        category: draftCategory,
        title: trimmedTitle,
        content: trimmedContent,
        source: trimmedSource || undefined,
      };
      onUpdateItem(updatedItem);
      if (readingItem?.id === editingItemId) {
        setReadingItem(updatedItem);
      }
      onShowToast('시황 브리핑이 수정되었습니다.');
    } else {
      const newItem: MarketNewsItem = {
        id: `news-${Date.now()}`,
        date: resolvedDate,
        category: draftCategory,
        title: trimmedTitle,
        content: trimmedContent,
        source: trimmedSource || undefined,
      };
      onAddItem(newItem);
      setStartIndex(0);
      onShowToast('일일 시황 브리핑이 등록되었습니다.');
    }

    setIsFormModalOpen(false);
    setEditingItemId(null);
    setFormError('');
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    if (readingItem?.id === deletingItem.id) {
      setReadingItem(null);
    }
    onDeleteItem(deletingItem.id);
    onShowToast('시황 브리핑이 삭제되었습니다.');
    setDeletingItem(null);
  };

  return (
    <section
      id="market-news"
      className="scroll-mt-20 border-t border-[#CBD5E1]/70 bg-[#f8fafc] py-12"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* 상단 헤더 영역 */}
        <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              일일 금속 스크랩 뉴스
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              국내·외 비철 및 철스크랩 주요 시황과 국제 시세 동향을 매일 확인하세요.
            </p>
          </div>

          {/* 우측 컨트롤 영역: 관리자 등록 + 슬라이드 버튼 + 전체보기 버튼 */}
          <div className="flex flex-wrap items-center gap-3">
            {isAdminUnlocked && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1e3a8a] whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>일일 뉴스 등록</span>
              </button>
            )}

            {/* 슬라이드 이전/다음 버튼 */}
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                disabled={!canSlidePrev}
                aria-label="이전 시황"
                className={`rounded-lg border p-2 transition-all ${
                  canSlidePrev
                    ? 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                    : 'border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed'
                }`}
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={!canSlideNext}
                aria-label="다음 시황"
                className={`rounded-lg border p-2 transition-all ${
                  canSlideNext
                    ? 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                    : 'border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed'
                }`}
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* 전체 보기 (스크롤 뷰 열기) 버튼 */}
            <button
              type="button"
              onClick={() => {
                setArchiveCategory('전체');
                setIsAllModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#1e3a8a] transition-all hover:border-blue-200 hover:bg-blue-50 whitespace-nowrap cursor-pointer"
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>전체 보기 ({items.length})</span>
            </button>
          </div>
        </div>

        {/* 카드 3개 그리드 영역 */}
        {visibleNews.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {visibleNews.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  {/* 뱃지 & 날짜 */}
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${getBadgeStyle(
                        item.category
                      )}`}
                    >
                      {item.category}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-num text-xs text-slate-400 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <time dateTime={item.date}>{item.date}</time>
                    </span>
                  </div>

                  {/* 제목 */}
                  <h3 className="mb-3 line-clamp-2 text-lg font-bold leading-snug text-slate-900">
                    {item.title}
                  </h3>

                  {/* 본문 요약 */}
                  <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {item.content}
                  </p>
                </div>

                {/* 하단 링크 & 관리자 버튼 */}
                <div className="mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setReadingItem(item)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1e3a8a] transition-colors hover:text-blue-700 whitespace-nowrap cursor-pointer"
                  >
                    <span>전체 브리핑 보기</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {isAdminUnlocked && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-[#1e3a8a] hover:text-[#1e3a8a]"
                        aria-label={`${item.title} 수정`}
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>수정</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingItem(item)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 transition-colors hover:border-red-600 hover:bg-red-50"
                        aria-label={`${item.title} 삭제`}
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>삭제</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500">
            <Newspaper className="h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-600">
              해당 카테고리에 등록된 시황 브리핑이 없습니다.
            </p>
          </div>
        )}

        {/* 하단 페이지 인디케이터 (현재 위치 표시) */}
        {items.length > VISIBLE_COUNT && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="tabular-nums">
              전체 {items.length}건 중 {safeStartIndex + 1}–
              {Math.min(safeStartIndex + VISIBLE_COUNT, items.length)}번째 시황 표시 중
            </span>
            <div className="flex gap-1.5">
              {Array.from({length: items.length - VISIBLE_COUNT + 1}).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStartIndex(idx)}
                  aria-label={`${idx + 1}번째 슬라이드로 이동`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    safeStartIndex === idx
                      ? 'w-6 bg-[#1e3a8a]'
                      : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 전체 보기 스크롤 모달 (아카이브) */}
      {isAllModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="market-news-archive-title"
          onClick={() => setIsAllModalOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 모달 상단 헤더 (고정) */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div>
                <h3
                  id="market-news-archive-title"
                  className="text-lg font-bold text-slate-900"
                >
                  일일 금속 스크랩 뉴스 전체 아카이브 ({archiveFilteredNews.length}건)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  스크롤하여 지난 날짜의 시황 브리핑을 모두 확인하실 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAllModalOpen(false)}
                aria-label="전체 아카이브 닫기"
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 모달 내 카테고리 필터 바 */}
            <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-100 bg-white px-6 py-3">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setArchiveCategory(category)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    archiveCategory === category
                      ? 'bg-[#1e3a8a] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* 모달 본문: 세로 스크롤 리스트 */}
            <div className="flex-1 space-y-4 overflow-y-auto bg-[#f8fafc] p-6">
              {archiveFilteredNews.length > 0 ? (
                archiveFilteredNews.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-slate-300"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span
                        className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${getBadgeStyle(
                          item.category
                        )}`}
                      >
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono-num text-xs text-slate-400 tabular-nums">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.date}
                      </span>
                    </div>
                    <h4 className="mb-2 text-base font-bold text-slate-900">{item.title}</h4>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {item.content}
                    </p>
                    {item.source && (
                      <p className="mt-3 text-xs text-slate-400">
                        출처 / 비고: {item.source}
                      </p>
                    )}
                    {isAdminUnlocked && (
                      <div className="mt-3 flex justify-end gap-1.5 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-[#1e3a8a] hover:text-[#1e3a8a]"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>수정</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingItem(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:border-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>삭제</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">
                  <Newspaper className="h-7 w-7 text-slate-400" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-600">
                    해당 카테고리에 등록된 시황 브리핑이 없습니다.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 개별 카드 전체 브리핑 상세 보기 모달 */}
      {readingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="market-brief-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReadingItem(null);
          }}
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${getBadgeStyle(
                      readingItem.category
                    )}`}
                  >
                    {readingItem.category}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-num text-xs text-slate-500 tabular-nums">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {readingItem.date}
                  </span>
                </div>
                <h3
                  id="market-brief-detail-title"
                  className="text-lg font-bold leading-snug text-slate-900 sm:text-xl"
                >
                  {readingItem.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setReadingItem(null)}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                aria-label="닫기"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>닫기</span>
              </button>
            </div>

            <div className="mt-4 max-h-[55vh] overflow-y-auto pr-1">
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {readingItem.content}
              </p>
            </div>

            {readingItem.source && (
              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">출처 / 비고:</span>{' '}
                {readingItem.source}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 관리자 전용 일일 뉴스 등록·수정 모달 */}
      {isAdminUnlocked && isFormModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="market-news-form-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFormModalOpen(false);
          }}
        >
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="market-news-form-title"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  {editingItemId ? '일일 시황 뉴스 수정' : '일일 시황 뉴스 등록'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  등록된 시황 브리핑은 현재 브라우저에 저장되며 게시판 최상단에 즉시 반영됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="입력 창 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="news-date-input"
                    className="mb-1.5 block text-xs font-semibold text-slate-600"
                  >
                    날짜
                  </label>
                  <input
                    id="news-date-input"
                    type="date"
                    value={draftDate}
                    onChange={(e) => setDraftDate(e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="news-category-select"
                    className="mb-1.5 block text-xs font-semibold text-slate-600"
                  >
                    카테고리
                  </label>
                  <select
                    id="news-category-select"
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value as NewsCategory)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-[#1e3a8a] focus:outline-none"
                  >
                    {NEWS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="news-title-input"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  제목 (헤드라인)
                </label>
                <input
                  id="news-title-input"
                  type="text"
                  value={draftTitle}
                  onChange={(e) => {
                    setDraftTitle(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="예: LME 전기동 및 알루미늄 일일 시황 동향"
                  className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1e3a8a] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="news-content-textarea"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  시황 요약 / 전체 브리핑 본문
                </label>
                <textarea
                  id="news-content-textarea"
                  rows={8}
                  value={draftContent}
                  onChange={(e) => {
                    setDraftContent(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="일일 금속 스크랩 시황 브리핑 내용을 입력하거나 붙여넣어 주세요..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#1e3a8a] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="news-source-input"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  출처 / 비고 (선택 사항)
                </label>
                <input
                  id="news-source-input"
                  type="text"
                  value={draftSource}
                  onChange={(e) => setDraftSource(e.target.value)}
                  placeholder="예: LME / 일일 브리핑"
                  className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1e3a8a] focus:outline-none"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {formError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1e3a8a]"
                >
                  {editingItemId ? '수정 완료' : '뉴스 등록'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 관리자 전용 시황 브리핑 삭제 확인 모달 */}
      {isAdminUnlocked && deletingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="market-news-delete-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeletingItem(null);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <h3
              id="market-news-delete-title"
              className="text-base font-bold text-slate-900"
            >
              시황 브리핑 삭제 확인
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              선택하신 시황 브리핑을 삭제하시겠습니까? 삭제된 내용은 즉시 목록에서 제거됩니다.
            </p>
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900">
              {deletingItem.title}
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="min-h-[44px] flex-1 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"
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
    </section>
  );
};
