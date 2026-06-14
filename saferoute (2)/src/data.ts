import { RouteItem, EmergencyContact } from './types';

export const INITIAL_ROUTES: RouteItem[] = [
  {
    id: 'route-1',
    name: 'En Güvenli Rota (Moda Sahili)',
    desc: 'Bol aydınlatmalı, 7/24 aktif bekçi kontrolü ve yoğun yaya trafiği bulunan sahil yolu.',
    time: '12 dk',
    distance: '850m',
    badge: 'Güvenli',
    icon: 'shield-heart',
    color: 'emerald',
    keywords: 'moda sahil sokağı aydınlık en güvenli rota kalabalık caddeler sahil yolu',
    illuminationScore: 9.5,
    crowdScore: 8.8,
    lightFrequencies: 95,
    lightIntensity: 88,
    isBookmarked: true,
  },
  {
    id: 'route-2',
    name: 'Ev - Okul Güvenli Rotası',
    desc: 'Mobesa kameraları ile kesintisiz izlenen, aydınlık ana cadde güzergahı.',
    time: '18 dk',
    distance: '1.2km',
    badge: 'Kameralı',
    icon: 'route',
    color: 'blue',
    keywords: 'ev okul rotası en güvenli hat kameralı cadde ana okul yolu',
    illuminationScore: 8.9,
    crowdScore: 7.2,
    lightFrequencies: 90,
    lightIntensity: 80,
    isBookmarked: false,
  },
  {
    id: 'route-3',
    name: 'Kadıköy Çarşı Alternatifi',
    desc: 'Esnafların yoğun olduğu ve sürekli açık dükkanların bulunduğu güven veren alternatif hat.',
    time: '25 dk',
    distance: '1.8km',
    icon: 'building',
    color: 'slate',
    keywords: 'çarşı esnaflar kalabalık aydınlık asayiş',
    illuminationScore: 8.2,
    crowdScore: 9.1,
    lightFrequencies: 85,
    lightIntensity: 78,
    isBookmarked: false,
  }
];

export const INITIAL_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-1',
    name: 'Annem',
    relation: 'Ebeveyn',
    phone: '0533 123 45 67',
    status: 'SMS Aktif',
  },
  {
    id: 'contact-2',
    name: 'Babam',
    relation: 'Ebeveyn',
    phone: '0532 987 65 43',
    status: 'SMS Aktif',
  }
];
