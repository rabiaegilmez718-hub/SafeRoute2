export type ScreenType = 'login' | 'map' | 'details' | 'routesList' | 'profile';

export interface RouteItem {
  id: string;
  name: string;
  desc: string;
  time: string;
  distance: string;
  badge?: string;
  icon: 'shield-heart' | 'route' | 'building' | 'house';
  color: 'emerald' | 'blue' | 'slate';
  keywords: string;
  illuminationScore: number;
  crowdScore: number;
  lightFrequencies: number;
  lightIntensity: number;
  isBookmarked?: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
  status: 'SMS Aktif' | 'Pasif';
}

export interface MapPOI {
  x: number;
  y: number;
  icon: string;
  label: string;
}

export interface MapPin {
  x: number;
  y: number;
  label: string;
  bg: string;
  dot: string;
}
