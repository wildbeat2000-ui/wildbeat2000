export type ScrapCategory = '비철스크랩' | '합금 / 특수금속' | '고철 / 기타 스크랩';

export interface ScrapPriceItem {
  id: string;
  category: ScrapCategory;
  name: string;
  pricePerKg: number;
  note: string;
  isExample?: boolean;
  isInquiry?: boolean;
}

export interface GalleryRecordItem {
  id: string;
  imageUrl: string;
  caption: string;
  isDefault?: boolean;
}

export interface CompanyConfig {
  companyName: string;
  phone: string;
  smsPhone: string;
  sameAsCallPhone: boolean;
  email: string;
  kakaoUrl: string;
  blog: string;
  warehouse: string;
  office: string;
}

export type NewsCategory = '비철금속' | '철스크랩' | '글로벌 LME';

export interface MarketNewsItem {
  id: string;
  date: string;
  category: NewsCategory;
  title: string;
  content: string;
  source?: string;
  isSample?: boolean;
}
