export type ScrapCategory = '고철/비철' | '특수금속';

export interface ScrapPriceItem {
  id: string;
  category: ScrapCategory;
  name: string;
  pricePerKg: number;
  note: string;
  isExample?: boolean;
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
  email: string;
  kakaoUrl: string;
}
