import React, {useCallback, useEffect, useState} from 'react';
import {
  AlertCircle,
  ArrowDown,
  Building2,
  CheckCircle2,
  Lock,
  Pencil,
  Unlock,
  X,
} from 'lucide-react';
import {AdminPasscodeModal} from './components/AdminPasscodeModal';
import {CalculatorSection} from './components/CalculatorSection';
import {CallFlipButton} from './components/CallFlipButton';
import {GallerySection} from './components/GallerySection';
import {MarketNewsSection} from './components/MarketNewsSection';
import {PriceTableSection} from './components/PriceTableSection';
import {
  fetchAllSiteDataFromSupabase,
  SupabaseSyncResult,
  syncCompanyConfigToSupabase,
  syncGalleryToSupabase,
  syncMarketNewsToSupabase,
  syncScrapPricesToSupabase,
} from './lib/supabaseStore';
import {CompanyConfig, GalleryRecordItem, MarketNewsItem, ScrapPriceItem} from './types';
import {formatTimestamp} from './utils/format';

// ============================================================================
// [배포용 기본 설정 상수] 추후 실제 운영 단가 및 연락처로 이곳만 수정하면 됩니다.
// ============================================================================
export const DEFAULT_SCRAP_PRICES: ScrapPriceItem[] = [
  {
    id: 'item-1',
    category: '비철스크랩',
    name: '[입력 필요: 품목 1]',
    pricePerKg: 0,
    isExample: true,
    note: '[입력 필요: 비고]',
  },
  {
    id: 'item-2',
    category: '비철스크랩',
    name: '[입력 필요: 품목 2]',
    pricePerKg: 0,
    isExample: true,
    note: '[입력 필요: 비고]',
  },
  {
    id: 'item-3',
    category: '합금 / 특수금속',
    name: '[입력 필요: 품목 3]',
    pricePerKg: 0,
    isExample: true,
    note: '[입력 필요: 비고]',
  },
  {
    id: 'item-4',
    category: '합금 / 특수금속',
    name: '[입력 필요: 품목 4]',
    pricePerKg: 0,
    isExample: true,
    note: '[입력 필요: 비고]',
  },
  {
    id: 'item-5',
    category: '고철 / 기타 스크랩',
    name: '[입력 필요: 품목 5]',
    pricePerKg: 0,
    isExample: true,
    note: '[입력 필요: 비고]',
  },
];

export const COMPANY_CONFIG: CompanyConfig = {
  companyName: 'T.M.C(보물금속)',
  phone: '[입력 필요: 영업팀장 전화번호]',
  smsPhone: '[입력 필요: 영업팀장 전화번호]',
  sameAsCallPhone: true,
  email: '[입력 필요: 영업팀장 이메일]',
  kakaoUrl: 'https://open.kakao.com/o/swab6qrf',
  blog: '[입력 필요: 공식 블로그 주소]',
  warehouse: '[입력 필요: 창고 주소]',
  office: '[입력 필요: 사무실 주소]',
};

export const ADMIN_PASSCODE = '0907';

export const DEFAULT_GALLERY_ITEMS: GalleryRecordItem[] = [
  {
    id: 'gallery-example-1',
    imageUrl: '/assets/aistudio/KakaoTalk_20261202_143709047_e95e2227.jpg',
    caption: '티타늄공장 초경링쏘 매입',
    isDefault: true,
  },
  {
    id: 'gallery-example-2',
    imageUrl: '/src/assets/images/gallery_steel_scrap_1796188679286.jpg',
    caption: 'OO현장 철스크랩 수량 수거 완료 (예시)',
    isDefault: true,
  },
  {
    id: 'gallery-example-3',
    imageUrl: '/src/assets/images/gallery_aluminum_scrap_1796188680445.jpg',
    caption: 'OO공장 알루미늄스크랩 수량 수거 완료 (예시)',
    isDefault: true,
  },
];

export const DEFAULT_MARKET_NEWS: MarketNewsItem[] = [
  {
    id: 'news-sample-1',
    date: '2026-12-09',
    title: '[예시] LME 전기동 및 알루미늄 일일 시황 동향',
    content:
      '글로벌 전기동 정련 공급 타이트 기조 속에 LME 3개월물 구리 가격이 견조한 지지선을 유지했으며, 알루미늄 역시 안정적인 산업 수요에 힘입어 보합 강세를 나타냈습니다.',
    source: 'LME / 일일 브리핑 (예시)',
    isSample: true,
  },
  {
    id: 'news-sample-2',
    date: '2026-12-09',
    title: '[예시] 국내 동·황동 스크랩 수급 및 매입 전망',
    content:
      '전선 제조사들의 4분기 원자재 확보 수요가 이어지면서 국내 스크랩 야적장 내 상동·황동 절분 유입이 안정적인 흐름을 보이고 있습니다.',
    source: '국내 스크랩 시황 데스크 (예시)',
    isSample: true,
  },
  {
    id: 'news-sample-3',
    date: '2026-12-09',
    title: '[예시] 중량 스크랩(생철·중량) 매입 단가 동향',
    content:
      '국내 주요 제강사들이 이번 주 기본 매입 단가를 동결한 가운데, 고품질 중량 스크랩 재고 확보 중심의 선별 매입 기조를 유지하고 있습니다.',
    source: '스크랩 시황 데스크 (예시)',
    isSample: true,
  },
  {
    id: 'news-sample-4',
    date: '2026-12-08',
    title: '[예시] 알루미늄 6061·압출 스크랩 해외 오퍼 동향',
    content:
      '동남아 및 인도향 알루미늄 스크랩 수요 회복세에 따라 국내 수출 물량 문의가 소폭 증가하고 있습니다.',
    source: '국내 스크랩 시황 데스크 (예시)',
    isSample: true,
  },
  {
    id: 'news-sample-5',
    date: '2026-12-07',
    title: '[예시] 철거 현장 발생 H빔·고철 물량 출하 분석',
    content:
      '연말 건설 현장 정리 물량이 일부 출회되면서 수도권 야적장 입고량이 전주 대비 소폭 상승했습니다.',
    source: '스크랩 시황 데스크 (예시)',
    isSample: true,
  },
  {
    id: 'news-sample-6',
    date: '2026-12-06',
    title: '[예시] 환율 변동성과 금속 스크랩 수입 원가 영향',
    content:
      '원/달러 환율 강세가 지속되면서 국내 금속 스크랩 매입 단가 산정 시 환율 프리미엄 반영 폭이 확대되고 있습니다.',
    source: 'LME / 일일 브리핑 (예시)',
    isSample: true,
  },
];

const HERO_IMAGE_PATH = '/assets/aistudio/Gemini_Generated_Image_vjc73uvjc73uvjc7_51d00611.png';

const STORAGE_KEYS = {
  prices: 'tmc_scrap_prices_v1',
  updatedAt: 'tmc_scrap_updated_at_v1',
  gallery: 'tmc_gallery_items_v1',
  companyConfig: 'tmc_company_config_v1',
  marketNews: 'tmc_market_news_v1',
};

function normalizeCategory(category: unknown): ScrapPriceItem['category'] {
  if (category === '합금 / 특수금속' || category === '특수금속') {
    return '합금 / 특수금속';
  }
  if (category === '고철 / 기타 스크랩' || category === '철스크랩') {
    return '고철 / 기타 스크랩';
  }
  return '비철스크랩';
}

function loadStoredPrices(): ScrapPriceItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.prices);
    if (!raw) return DEFAULT_SCRAP_PRICES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((item) => ({
        ...item,
        category: normalizeCategory(item.category),
      }));
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SCRAP_PRICES;
}

function loadStoredUpdatedAt(): string {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.updatedAt);
    if (raw) return raw;
  } catch {
    // ignore storage errors
  }
  return formatTimestamp(new Date());
}

function loadStoredGallery(): GalleryRecordItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.gallery);
    if (!raw) return DEFAULT_GALLERY_ITEMS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_GALLERY_ITEMS;
}

function loadStoredCompanyConfig(): CompanyConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.companyConfig);
    if (!raw) return COMPANY_CONFIG;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const phone = typeof parsed.phone === 'string' ? parsed.phone : COMPANY_CONFIG.phone;
      const sameAsCallPhone =
        typeof parsed.sameAsCallPhone === 'boolean' ? parsed.sameAsCallPhone : true;
      const smsPhone = sameAsCallPhone
        ? phone
        : typeof parsed.smsPhone === 'string' && parsed.smsPhone.trim()
          ? parsed.smsPhone
          : phone;
      return {
        companyName:
          typeof parsed.companyName === 'string' && parsed.companyName.trim()
            ? parsed.companyName
            : COMPANY_CONFIG.companyName,
        phone,
        smsPhone,
        sameAsCallPhone,
        email: typeof parsed.email === 'string' ? parsed.email : COMPANY_CONFIG.email,
        kakaoUrl:
          typeof parsed.kakaoUrl === 'string' ? parsed.kakaoUrl : COMPANY_CONFIG.kakaoUrl,
        blog: typeof parsed.blog === 'string' ? parsed.blog : COMPANY_CONFIG.blog,
        warehouse:
          typeof parsed.warehouse === 'string' ? parsed.warehouse : COMPANY_CONFIG.warehouse,
        office: typeof parsed.office === 'string' ? parsed.office : COMPANY_CONFIG.office,
      };
    }
  } catch {
    // ignore storage errors
  }
  return COMPANY_CONFIG;
}

function loadStoredMarketNews(): MarketNewsItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.marketNews);
    if (!raw) return DEFAULT_MARKET_NEWS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      if (parsed.length === 3 && parsed.every((item) => item?.isSample)) {
        return DEFAULT_MARKET_NEWS;
      }
      return parsed.map((item) => {
        if (item?.isSample) {
          const localizedSample = DEFAULT_MARKET_NEWS.find((s) => s.id === item.id);
          if (localizedSample) return localizedSample;
        }
        return item;
      });
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_MARKET_NEWS;
}

export default function App() {
  const [prices, setPrices] = useState<ScrapPriceItem[]>(loadStoredPrices);
  const [lastUpdated, setLastUpdated] = useState<string>(loadStoredUpdatedAt);
  const [galleryItems, setGalleryItems] = useState<GalleryRecordItem[]>(loadStoredGallery);
  const [marketNews, setMarketNews] = useState<MarketNewsItem[]>(loadStoredMarketNews);
  const [companyConfig, setCompanyConfig] = useState<CompanyConfig>(loadStoredCompanyConfig);
  const [isEditingCompanyInfo, setIsEditingCompanyInfo] = useState<boolean>(false);
  const [companyDraft, setCompanyDraft] = useState<CompanyConfig>(loadStoredCompanyConfig);
  const [selectedItemId, setSelectedItemId] = useState<string>(() => loadStoredPrices()[0]?.id ?? '');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<{message: string; type: 'success' | 'error'} | null>(
    null
  );
  const [heroImageBroken, setHeroImageBroken] = useState<boolean>(false);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({message, type});
  }, []);

  const reportSupabaseResult = useCallback(
    (result: SupabaseSyncResult, successMessage?: string) => {
      if (!result.ok) {
        showToast(
          `Supabase DB 저장 실패: ${result.errorMessage ?? '알 수 없는 오류가 발생했습니다.'}`,
          'error'
        );
        return;
      }
      if (successMessage) {
        showToast(successMessage, 'success');
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!toast) return;
    const duration = toast.type === 'error' ? 7000 : 2600;
    const timer = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!prices.some((p) => p.id === selectedItemId) && prices[0]) {
      setSelectedItemId(prices[0].id);
    }
  }, [prices, selectedItemId]);

  useEffect(() => {
    if (!isAdminUnlocked) {
      setIsEditingCompanyInfo(false);
    }
  }, [isAdminUnlocked]);

  useEffect(() => {
    const currentUrl = window.location.origin + window.location.pathname;
    const ogImageUrl = `${window.location.origin}/og-image.jpg`;

    const setMetaTag = (attr: 'property' | 'name', key: string, value: string) => {
      let tag = document.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', value);
    };

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', currentUrl);

    setMetaTag('property', 'og:url', currentUrl);
    setMetaTag('property', 'og:image', ogImageUrl);
    setMetaTag('name', 'twitter:image', ogImageUrl);
  }, []);

  useEffect(() => {
    let isMounted = true;
    void fetchAllSiteDataFromSupabase(COMPANY_CONFIG).then((remote) => {
      if (!isMounted || !remote) return;

      if (remote.prices && remote.prices.length > 0) {
        setPrices(remote.prices);
        try {
          window.localStorage.setItem(STORAGE_KEYS.prices, JSON.stringify(remote.prices));
        } catch {
          // ignore storage errors
        }
      }

      if (remote.pricesUpdatedAt) {
        setLastUpdated(remote.pricesUpdatedAt);
        try {
          window.localStorage.setItem(STORAGE_KEYS.updatedAt, remote.pricesUpdatedAt);
        } catch {
          // ignore storage errors
        }
      }

      if (remote.galleryItems && remote.galleryItems.length > 0) {
        setGalleryItems(remote.galleryItems);
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.gallery,
            JSON.stringify(remote.galleryItems)
          );
        } catch {
          // ignore storage errors
        }
      }

      if (remote.marketNews && remote.marketNews.length > 0) {
        setMarketNews(remote.marketNews);
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.marketNews,
            JSON.stringify(remote.marketNews)
          );
        } catch {
          // ignore storage errors
        }
      }

      if (remote.companyConfig) {
        setCompanyConfig(remote.companyConfig);
        setCompanyDraft(remote.companyConfig);
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.companyConfig,
            JSON.stringify(remote.companyConfig)
          );
        } catch {
          // ignore storage errors
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const handleSelectRowFromTable = (id: string) => {
    setSelectedItemId(id);
    scrollToSection('calculator');
  };

  const handleSavePrices = (updatedPrices: ScrapPriceItem[]) => {
    const nowFormatted = formatTimestamp(new Date());
    setPrices(updatedPrices);
    setLastUpdated(nowFormatted);
    try {
      window.localStorage.setItem(STORAGE_KEYS.prices, JSON.stringify(updatedPrices));
      window.localStorage.setItem(STORAGE_KEYS.updatedAt, nowFormatted);
    } catch {
      showToast('브라우저 저장 공간이 부족하여 일부 변경 사항이 유지되지 않을 수 있습니다.', 'error');
    }
    void syncScrapPricesToSupabase(updatedPrices, companyConfig, nowFormatted).then((res) => {
      reportSupabaseResult(res);
    });
  };

  const handleAddGalleryItem = (newItem: GalleryRecordItem) => {
    const updated = [newItem, ...galleryItems];
    try {
      window.localStorage.setItem(STORAGE_KEYS.gallery, JSON.stringify(updated));
      setGalleryItems(updated);
      void syncGalleryToSupabase(updated).then((res) => {
        reportSupabaseResult(res);
      });
    } catch {
      showToast(
        '저장 용량이 초과되어 사진을 저장할 수 없습니다. 기존 사진을 삭제한 뒤 다시 시도해 주세요.',
        'error'
      );
    }
  };

  const handleUpdateGalleryItem = (updatedItem: GalleryRecordItem) => {
    const updated = galleryItems.map((item) =>
      item.id === updatedItem.id ? updatedItem : item
    );
    try {
      window.localStorage.setItem(STORAGE_KEYS.gallery, JSON.stringify(updated));
      setGalleryItems(updated);
      showToast('실적 카드가 수정되었습니다.');
      void syncGalleryToSupabase(updated).then((res) => {
        reportSupabaseResult(res);
      });
    } catch {
      showToast('저장 용량이 초과되어 변경 사항을 저장할 수 없습니다.', 'error');
    }
  };

  const handleDeleteGalleryItem = (id: string) => {
    const updated = galleryItems.filter((item) => item.id !== id);
    setGalleryItems(updated);
    try {
      window.localStorage.setItem(STORAGE_KEYS.gallery, JSON.stringify(updated));
      showToast('실적 사진이 삭제되었습니다.');
    } catch {
      // ignore
    }
    void syncGalleryToSupabase(updated).then((res) => {
      reportSupabaseResult(res);
    });
  };

  const handleAddNewsItem = (newItem: MarketNewsItem) => {
    const updated = [newItem, ...marketNews];
    setMarketNews(updated);
    try {
      window.localStorage.setItem(STORAGE_KEYS.marketNews, JSON.stringify(updated));
    } catch {
      showToast('브라우저 저장 공간이 부족하여 일부 변경 사항이 유지되지 않을 수 있습니다.', 'error');
    }
    void syncMarketNewsToSupabase(updated).then((res) => {
      reportSupabaseResult(res);
    });
  };

  const handleUpdateNewsItem = (updatedItem: MarketNewsItem) => {
    const updated = marketNews.map((item) =>
      item.id === updatedItem.id ? updatedItem : item
    );
    setMarketNews(updated);
    try {
      window.localStorage.setItem(STORAGE_KEYS.marketNews, JSON.stringify(updated));
    } catch {
      showToast('브라우저 저장 공간이 부족하여 일부 변경 사항이 유지되지 않을 수 있습니다.', 'error');
    }
    void syncMarketNewsToSupabase(updated).then((res) => {
      reportSupabaseResult(res);
    });
  };

  const handleDeleteNewsItem = (id: string) => {
    const updated = marketNews.filter((item) => item.id !== id);
    setMarketNews(updated);
    try {
      window.localStorage.setItem(STORAGE_KEYS.marketNews, JSON.stringify(updated));
    } catch {
      // ignore
    }
    void syncMarketNewsToSupabase(updated).then((res) => {
      reportSupabaseResult(res);
    });
  };

  const handleAdminButtonClick = () => {
    if (isAdminUnlocked) {
      setIsAdminUnlocked(false);
      showToast('관리자 모드가 잠금 처리되었습니다.');
    } else {
      setIsAdminModalOpen(true);
    }
  };

  const handleStartEditCompanyInfo = () => {
    setCompanyDraft(companyConfig);
    setIsEditingCompanyInfo(true);
  };

  const handleCancelEditCompanyInfo = () => {
    setCompanyDraft(companyConfig);
    setIsEditingCompanyInfo(false);
  };

  const handleSaveCompanyInfo = (e: React.FormEvent) => {
    e.preventDefault();
    const nextPhone = companyDraft.phone.trim() || COMPANY_CONFIG.phone;
    const updated: CompanyConfig = {
      ...companyConfig,
      phone: nextPhone,
      smsPhone: companyConfig.sameAsCallPhone ? nextPhone : companyConfig.smsPhone,
      email: companyDraft.email.trim() || COMPANY_CONFIG.email,
      blog: companyDraft.blog.trim() || COMPANY_CONFIG.blog,
      warehouse: companyDraft.warehouse.trim() || COMPANY_CONFIG.warehouse,
      office: companyDraft.office.trim() || COMPANY_CONFIG.office,
    };
    setCompanyConfig(updated);
    setIsEditingCompanyInfo(false);
    try {
      window.localStorage.setItem(STORAGE_KEYS.companyConfig, JSON.stringify(updated));
    } catch {
      showToast('브라우저 저장 공간이 부족하여 변경 사항이 유지되지 않을 수 있습니다.', 'error');
    }
    void syncCompanyConfigToSupabase(updated, lastUpdated).then((res) => {
      reportSupabaseResult(res, '회사 연락처 및 위치 정보가 저장되었습니다.');
    });
  };

  const handleUpdatePhoneNumbers = (next: {
    callPhone: string;
    smsPhone: string;
    sameAsCall: boolean;
  }) => {
    const resolvedCallPhone = next.callPhone.trim() || COMPANY_CONFIG.phone;
    const resolvedSmsPhone = next.sameAsCall
      ? resolvedCallPhone
      : next.smsPhone.trim() || resolvedCallPhone;
    const updated: CompanyConfig = {
      ...companyConfig,
      phone: resolvedCallPhone,
      smsPhone: resolvedSmsPhone,
      sameAsCallPhone: next.sameAsCall,
    };
    setCompanyConfig(updated);
    try {
      window.localStorage.setItem(STORAGE_KEYS.companyConfig, JSON.stringify(updated));
    } catch {
      showToast('브라우저 저장 공간이 부족하여 변경 사항이 유지되지 않을 수 있습니다.', 'error');
    }
    void syncCompanyConfigToSupabase(updated, lastUpdated).then((res) => {
      reportSupabaseResult(res, '상담 전화 및 문자 번호가 저장되었습니다.');
    });
  };

  const isBlogExternalUrl = /^https?:\/\//i.test(companyConfig.blog.trim());

  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      {/* 헤더 */}
      <header className="sticky top-0 z-30 border-b border-[#CBD5E1] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-8 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            aria-label="T.M.C(보물금속) 페이지 맨 위로 이동"
            className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] rounded"
          >
            <img
              src="/assets/aistudio/tmc_header_logo.png"
              alt="T.M.C Treasure Metal Company"
              referrerPolicy="no-referrer"
              className="h-7 w-auto max-w-[128px] bg-transparent object-contain sm:h-8 sm:max-w-[160px]"
            />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            <a
              href="#price-table"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('price-table');
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              매입 단가표
            </a>
            <a
              href="#calculator"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('calculator');
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              견적 계산기
            </a>
            <a
              href="#gallery"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('gallery');
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              수거 실적
            </a>
            <a
              href="#market-news"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('market-news');
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              스크랩뉴스
            </a>
          </nav>

          <div className="flex flex-col items-end rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 text-[10px] leading-tight font-medium text-[#475569] shrink-0 sm:flex-row sm:items-center sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs">
            <span className="font-semibold text-[#0F172A] whitespace-nowrap">
              오늘의 확정 매입 단가
            </span>
            <span aria-hidden="true" className="hidden text-[#CBD5E1] sm:inline">
              |
            </span>
            <span className="font-mono-num text-[#1E3A8A] tabular-nums whitespace-nowrap">
              {lastUpdated}
            </span>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 히어로 섹션 */}
        <section className="border-b border-[#CBD5E1]/70 bg-white py-8 sm:py-12 lg:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
              <div className="flex flex-col justify-center lg:col-span-6">
                <h1 className="mx-auto w-full break-keep text-center text-[22px] font-bold leading-[1.35] tracking-tight text-[#0F172A] sm:text-4xl sm:leading-tight">
                  <span className="block">
                    <img
                      src="/assets/aistudio/KakaoTalk_20261209_162211693_eca6f30c.jpg"
                      alt="T.M.C(보물금속)"
                      referrerPolicy="no-referrer"
                      className="mx-auto h-32 w-auto max-w-[240px] object-contain sm:h-40 sm:max-w-[320px] lg:h-44"
                    />
                  </span>
                  <span className="mt-2 block sm:mt-3">B2B 금속스크랩 매입 안내</span>
                </h1>
                <p className="mt-3 mx-auto max-w-xl text-center text-sm leading-relaxed text-[#475569] sm:mt-4 sm:text-base">
                  보물같은 신뢰를 바탕으로 귀사의 자원을 바로 견적지원 해드립니다.
                </p>

                <div className="mx-auto mt-6 flex w-full max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:items-center sm:justify-center">
                  <button
                    type="button"
                    onClick={() => scrollToSection('calculator')}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-6 text-sm font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap sm:w-auto sm:min-w-[176px]"
                  >
                    <span>단가 및 견적 계산</span>
                    <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>

                  <CallFlipButton
                    callPhone={companyConfig.phone}
                    variant="hero"
                    onShowToast={showToast}
                  />
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] lg:h-full">
                  {!heroImageBroken ? (
                    <img
                      src={HERO_IMAGE_PATH}
                      alt="T.M.C(보물금속) 현장 담당자 및 금속스크랩 매입 야적장"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageBroken(true)}
                      className="h-full w-full object-cover object-[center_20%]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#F8FAFC] p-6 text-center text-[#64748B]">
                      <Building2 className="h-10 w-10 text-[#475569]" aria-hidden="true" />
                      <span className="text-sm font-semibold text-[#0F172A]">
                        T.M.C(보물금속) B2B 금속스크랩 매입 센터
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 오늘의 매입 단가표 섹션 */}
        <PriceTableSection
          prices={prices}
          selectedItemId={selectedItemId}
          onSelectItem={handleSelectRowFromTable}
          isAdminUnlocked={isAdminUnlocked}
          onSavePrices={handleSavePrices}
          onLockAdmin={() => {
            setIsAdminUnlocked(false);
            showToast('관리자 모드가 잠금 처리되었습니다.');
          }}
          onShowToast={showToast}
        />

        {/* 예상 매입액 계산기 & 다채널 견적 전달 섹션 */}
        <CalculatorSection
          prices={prices}
          selectedItemId={selectedItemId}
          onSelectItem={setSelectedItemId}
          companyConfig={companyConfig}
          isAdminUnlocked={isAdminUnlocked}
          onUpdatePhoneNumbers={handleUpdatePhoneNumbers}
          onShowToast={showToast}
        />

        {/* 주요 현장 매입·수거 실적 갤러리 섹션 */}
        <GallerySection
          items={galleryItems}
          isAdminUnlocked={isAdminUnlocked}
          onAddItem={handleAddGalleryItem}
          onUpdateItem={handleUpdateGalleryItem}
          onDeleteItem={handleDeleteGalleryItem}
          onShowToast={showToast}
        />

        {/* 일일 금속 스크랩 뉴스 게시판 섹션 */}
        <MarketNewsSection
          items={marketNews}
          isAdminUnlocked={isAdminUnlocked}
          onAddItem={handleAddNewsItem}
          onUpdateItem={handleUpdateNewsItem}
          onDeleteItem={handleDeleteNewsItem}
          onShowToast={showToast}
        />
      </main>

      {/* 푸터 (하단 고정 바에 가리지 않도록 pb-24 확보) */}
      <footer className="border-t border-[#CBD5E1] bg-[#F8FAFC] pt-10 pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="space-y-2 text-xs leading-relaxed text-[#475569] sm:text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-[#0F172A]">{companyConfig.companyName}</p>
              {isAdminUnlocked && !isEditingCompanyInfo && (
                <button
                  type="button"
                  onClick={handleStartEditCompanyInfo}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#1E3A8A]/40 bg-white px-3 text-xs font-semibold text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>업체 정보 수정</span>
                </button>
              )}
            </div>

            {isAdminUnlocked && isEditingCompanyInfo ? (
              <form
                onSubmit={handleSaveCompanyInfo}
                className="mt-3 rounded-xl border border-[#1E3A8A]/30 bg-white p-4 shadow-xs"
              >
                <p className="mb-3 text-xs font-bold text-[#0F172A] sm:text-sm">
                  관리자 전용 푸터 정보 수정
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label
                      htmlFor="footer-edit-phone"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      전화
                    </label>
                    <input
                      id="footer-edit-phone"
                      type="text"
                      value={companyDraft.phone}
                      onChange={(e) =>
                        setCompanyDraft((prev) => ({...prev, phone: e.target.value}))
                      }
                      placeholder="예: 010-1234-5678"
                      className="min-h-[40px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none sm:text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="footer-edit-email"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      이메일
                    </label>
                    <input
                      id="footer-edit-email"
                      type="text"
                      value={companyDraft.email}
                      onChange={(e) =>
                        setCompanyDraft((prev) => ({...prev, email: e.target.value}))
                      }
                      placeholder="예: contact@tmc.co.kr"
                      className="min-h-[40px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none sm:text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="footer-edit-blog"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      블로그
                    </label>
                    <input
                      id="footer-edit-blog"
                      type="text"
                      value={companyDraft.blog}
                      onChange={(e) =>
                        setCompanyDraft((prev) => ({...prev, blog: e.target.value}))
                      }
                      placeholder="예: https://blog.naver.com/..."
                      className="min-h-[40px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none sm:text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="footer-edit-warehouse"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      창고
                    </label>
                    <input
                      id="footer-edit-warehouse"
                      type="text"
                      value={companyDraft.warehouse}
                      onChange={(e) =>
                        setCompanyDraft((prev) => ({...prev, warehouse: e.target.value}))
                      }
                      placeholder="예: 경기도 화성시 OO로 123"
                      className="min-h-[40px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none sm:text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="footer-edit-office"
                      className="mb-1 block text-xs font-semibold text-[#475569]"
                    >
                      사무실
                    </label>
                    <input
                      id="footer-edit-office"
                      type="text"
                      value={companyDraft.office}
                      onChange={(e) =>
                        setCompanyDraft((prev) => ({...prev, office: e.target.value}))
                      }
                      placeholder="예: 경기도 안산시 OO로 456"
                      className="min-h-[40px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCancelEditCompanyInfo}
                    className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] sm:text-sm"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1E3A8A] sm:text-sm"
                  >
                    저장
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p className="break-words">
                  전화 {companyConfig.phone} <span className="mx-1.5 text-[#CBD5E1]">|</span> 이메일{' '}
                  {companyConfig.email} <span className="mx-1.5 text-[#CBD5E1]">|</span> 블로그{' '}
                  {isBlogExternalUrl ? (
                    <a
                      href={companyConfig.blog}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#1E3A8A] underline-offset-2 hover:underline"
                    >
                      {companyConfig.blog}
                    </a>
                  ) : (
                    companyConfig.blog
                  )}
                </p>
                <p className="break-words">
                  창고 {companyConfig.warehouse} <span className="mx-1.5 text-[#CBD5E1]">|</span>{' '}
                  사무실 {companyConfig.office}
                </p>
              </>
            )}

            <p className="text-xs text-[#64748B]">
              본 페이지는 매입 단가 및 실적 안내 전용이며, 문의업체의 정보는 일절 수집하거나 공개하지 않습니다.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-end border-t border-[#CBD5E1] pt-5">
            <button
              type="button"
              onClick={handleAdminButtonClick}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#64748B] hover:bg-white hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
              aria-label={isAdminUnlocked ? '관리자 모드 잠금' : '관리자 모드 열기'}
            >
              {isAdminUnlocked ? (
                <>
                  <Unlock className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
                  <span className="text-[#1E3A8A]">관리자 해제됨</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>관리자</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* 하단 고정 빠른 문의 바 */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#CBD5E1] bg-white/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-2.5 px-4 py-2 sm:px-6">
          <button
            type="button"
            onClick={() => scrollToSection('calculator')}
            className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#475569] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap sm:text-sm"
          >
            예상 견적 확인
          </button>
          <CallFlipButton
            callPhone={companyConfig.phone}
            variant="sticky"
            onShowToast={showToast}
          />
        </div>
      </div>

      {/* 토스트 알림 */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
          className={`fixed bottom-20 left-1/2 z-50 flex max-w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white shadow-lg sm:text-sm ${
            toast.type === 'error'
              ? 'border border-[#FCA5A5]/40 bg-[#991B1B]'
              : 'bg-[#0F172A]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
          )}
          <span className="break-words">{toast.message}</span>
          {toast.type === 'error' && (
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="에러 알림 닫기"
              className="ml-1 shrink-0 rounded p-0.5 text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* 관리자 확인 코드 모달 */}
      <AdminPasscodeModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        expectedPasscode={ADMIN_PASSCODE}
        onUnlockSuccess={() => {
          setIsAdminUnlocked(true);
          showToast('앱 제공자 관리 모드가 활성화되었습니다.');
        }}
      />
    </div>
  );
}
