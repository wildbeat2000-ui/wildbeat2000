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

export interface MarketNewsItem {
  id: string;
  date: string;
  category?: string;
  title: string;
  content: string;
  source?: string;
  isSample?: boolean;
}
