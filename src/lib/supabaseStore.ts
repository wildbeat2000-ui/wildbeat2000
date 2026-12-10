import {
  CompanyConfig,
  GalleryRecordItem,
  MarketNewsItem,
  ScrapCategory,
  ScrapPriceItem,
} from '../types';
import {isSupabaseConfigured, supabase, supabaseConfigError} from './supabase';

const SITE_DATA_TABLE = 'tmc_site_data';

const ROW_IDS = {
  prices: 'prices',
  gallery: 'gallery',
  marketNews: 'market_news',
  companyConfig: 'company_config',
} as const;

interface SiteDataRow {
  id: string;
  data: Record<string, unknown> | null;
  updated_at?: string;
}

export interface RemoteSiteData {
  prices: ScrapPriceItem[] | null;
  pricesUpdatedAt: string | null;
  galleryItems: GalleryRecordItem[] | null;
  marketNews: MarketNewsItem[] | null;
  companyConfig: CompanyConfig | null;
}

export interface SupabaseSyncResult {
  ok: boolean;
  errorMessage?: string;
}

function formatSupabaseError(error: {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}): string {
  const parts = [
    error.code ? `[${error.code}]` : '',
    error.message || 'Supabase 요청 중 오류가 발생했습니다.',
    error.hint ? `(${error.hint})` : '',
  ].filter(Boolean);
  return parts.join(' ');
}

function normalizeScrapCategory(value: unknown): ScrapCategory {
  if (value === '합금 / 특수금속' || value === '특수금속') {
    return '합금 / 특수금속';
  }
  if (value === '고철 / 기타 스크랩' || value === '철스크랩') {
    return '고철 / 기타 스크랩';
  }
  return '비철스크랩';
}

function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}

function sanitizeExternalOrTextValue(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (/^(javascript|vbscript|data):/i.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

function sanitizeScrapPrices(rawItems: unknown): ScrapPriceItem[] | null {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return null;
  return rawItems
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: String(item.id ?? ''),
      category: normalizeScrapCategory(item.category),
      name: String(item.name ?? ''),
      pricePerKg:
        typeof item.pricePerKg === 'number' && Number.isFinite(item.pricePerKg)
          ? Math.max(0, Math.round(item.pricePerKg))
          : 0,
      note: String(item.note ?? ''),
      isExample: Boolean(item.isExample),
      isInquiry: Boolean(item.isInquiry),
    }))
    .filter((item) => Boolean(item.id));
}

function sanitizeGalleryItems(rawItems: unknown): GalleryRecordItem[] | null {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return null;
  const mapped = rawItems
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: String(item.id ?? ''),
      imageUrl: sanitizeImageUrl(String(item.imageUrl ?? '')),
      caption: String(item.caption ?? ''),
      isDefault: Boolean(item.isDefault),
    }))
    .filter((item) => Boolean(item.id && item.imageUrl));
  return mapped.length > 0 ? mapped : null;
}

function sanitizeMarketNews(rawItems: unknown): MarketNewsItem[] | null {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return null;
  const mapped = rawItems
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: String(item.id ?? ''),
      date: String(item.date ?? ''),
      title: String(item.title ?? ''),
      content: String(item.content ?? ''),
      source: typeof item.source === 'string' && item.source.trim() ? item.source : undefined,
      isSample: Boolean(item.isSample),
    }))
    .filter((item) => Boolean(item.id && item.title));
  return mapped.length > 0 ? mapped : null;
}

function sanitizeCompanyConfig(
  rawData: unknown,
  defaultConfig: CompanyConfig
): CompanyConfig | null {
  if (!rawData || typeof rawData !== 'object') return null;
  const raw = rawData as Record<string, unknown>;
  const phone =
    typeof raw.phone === 'string' && raw.phone.trim() ? raw.phone : defaultConfig.phone;
  const sameAsCallPhone =
    typeof raw.sameAsCallPhone === 'boolean' ? raw.sameAsCallPhone : true;
  const smsPhone = sameAsCallPhone
    ? phone
    : typeof raw.smsPhone === 'string' && raw.smsPhone.trim()
      ? raw.smsPhone
      : phone;

  return {
    companyName:
      typeof raw.companyName === 'string' && raw.companyName.trim()
        ? raw.companyName
        : defaultConfig.companyName,
    phone,
    smsPhone,
    sameAsCallPhone,
    email: typeof raw.email === 'string' ? raw.email : defaultConfig.email,
    kakaoUrl: sanitizeExternalOrTextValue(
      typeof raw.kakaoUrl === 'string' ? raw.kakaoUrl : defaultConfig.kakaoUrl,
      defaultConfig.kakaoUrl
    ),
    blog: sanitizeExternalOrTextValue(
      typeof raw.blog === 'string' ? raw.blog : defaultConfig.blog,
      defaultConfig.blog
    ),
    warehouse: typeof raw.warehouse === 'string' ? raw.warehouse : defaultConfig.warehouse,
    office: typeof raw.office === 'string' ? raw.office : defaultConfig.office,
  };
}

export async function fetchAllSiteDataFromSupabase(
  defaultCompanyConfig: CompanyConfig
): Promise<RemoteSiteData | null> {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  try {
    const {data, error} = await supabase
      .from(SITE_DATA_TABLE)
      .select('id,data,updated_at')
      .in('id', Object.values(ROW_IDS));

    if (error || !Array.isArray(data)) {
      return null;
    }

    const rowMap = new Map<string, Record<string, unknown>>();
    for (const row of data as SiteDataRow[]) {
      if (row?.id && row.data && typeof row.data === 'object') {
        rowMap.set(row.id, row.data);
      }
    }

    const pricesPayload = rowMap.get(ROW_IDS.prices);
    const prices = pricesPayload ? sanitizeScrapPrices(pricesPayload.items) : null;
    const pricesUpdatedAt =
      pricesPayload && typeof pricesPayload.updatedAt === 'string' && pricesPayload.updatedAt.trim()
        ? pricesPayload.updatedAt
        : null;

    const galleryPayload = rowMap.get(ROW_IDS.gallery);
    const galleryItems = galleryPayload ? sanitizeGalleryItems(galleryPayload.items) : null;

    const newsPayload = rowMap.get(ROW_IDS.marketNews);
    const marketNews = newsPayload ? sanitizeMarketNews(newsPayload.items) : null;

    const companyPayload = rowMap.get(ROW_IDS.companyConfig);
    const companyConfig = companyPayload
      ? sanitizeCompanyConfig(companyPayload, defaultCompanyConfig)
      : null;

    return {
      prices,
      pricesUpdatedAt,
      galleryItems,
      marketNews,
      companyConfig,
    };
  } catch {
    return null;
  }
}

async function upsertSiteDataRow(
  id: string,
  data: Record<string, unknown>
): Promise<SupabaseSyncResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      errorMessage: supabaseConfigError ?? 'Supabase 클라이언트가 초기화되지 않았습니다.',
    };
  }
  try {
    const {error} = await supabase.from(SITE_DATA_TABLE).upsert(
      {
        id,
        data,
        updated_at: new Date().toISOString(),
      },
      {onConflict: 'id'}
    );
    if (error) {
      return {
        ok: false,
        errorMessage: formatSupabaseError(error),
      };
    }
    return {ok: true};
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error ? err.message : '네트워크 통신 중 알 수 없는 오류가 발생했습니다.',
    };
  }
}

export async function syncScrapPricesToSupabase(
  prices: ScrapPriceItem[],
  companyConfig: CompanyConfig,
  updatedAt: string
): Promise<SupabaseSyncResult> {
  const sanitized = sanitizeScrapPrices(prices) ?? [];
  const pricesRes = await upsertSiteDataRow(ROW_IDS.prices, {
    items: sanitized,
    updatedAt: String(updatedAt),
  });
  if (!pricesRes.ok) {
    return pricesRes;
  }
  return syncCompanyConfigToSupabase(companyConfig);
}

export async function syncGalleryToSupabase(
  items: GalleryRecordItem[]
): Promise<SupabaseSyncResult> {
  const sanitized = sanitizeGalleryItems(items) ?? [];
  return upsertSiteDataRow(ROW_IDS.gallery, {
    items: sanitized,
  });
}

export async function syncMarketNewsToSupabase(
  items: MarketNewsItem[]
): Promise<SupabaseSyncResult> {
  const sanitized = sanitizeMarketNews(items) ?? [];
  return upsertSiteDataRow(ROW_IDS.marketNews, {
    items: sanitized,
  });
}

export async function syncCompanyConfigToSupabase(
  config: CompanyConfig,
  _pricesUpdatedAt?: string
): Promise<SupabaseSyncResult> {
  const sanitized = sanitizeCompanyConfig(config, config) ?? config;
  return upsertSiteDataRow(ROW_IDS.companyConfig, {
    companyName: sanitized.companyName,
    phone: sanitized.phone,
    smsPhone: sanitized.smsPhone,
    sameAsCallPhone: sanitized.sameAsCallPhone,
    email: sanitized.email,
    kakaoUrl: sanitized.kakaoUrl,
    blog: sanitized.blog,
    warehouse: sanitized.warehouse,
    office: sanitized.office,
  });
}
