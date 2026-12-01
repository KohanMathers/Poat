export interface SizePreset {
  id: string;
  label: string;
  group: string;
  width: number;
  height: number;
  note?: string;
}

export const SIZE_PRESETS: SizePreset[] = [
  { id: 'ig-post', label: 'Instagram post', group: 'Social media', width: 1080, height: 1350 },
  { id: 'square', label: 'Square post', group: 'Social media', width: 1080, height: 1080 },
  { id: 'story', label: 'Story', group: 'Social media', width: 1080, height: 1920 },
  { id: 'fb-post', label: 'Facebook post', group: 'Social media', width: 1200, height: 630 },
  { id: 'x-post', label: 'X post', group: 'Social media', width: 1600, height: 900 },
  { id: 'linkedin-banner', label: 'LinkedIn banner', group: 'Social media', width: 1584, height: 396 },
  { id: 'yt-thumb', label: 'YouTube thumbnail', group: 'Video', width: 1280, height: 720 },
  { id: 'yt-banner', label: 'YouTube banner', group: 'Video', width: 2560, height: 1440 },
  { id: 'presentation', label: 'Presentation', group: 'Presentations', width: 1920, height: 1080 },
  { id: 'presentation-43', label: 'Presentation (4:3)', group: 'Presentations', width: 1024, height: 768 },
  { id: 'a4', label: 'A4 document', group: 'Print', width: 794, height: 1123, note: '210 × 297 mm' },
  { id: 'letter', label: 'US Letter', group: 'Print', width: 816, height: 1056, note: '8.5 × 11 in' },
  { id: 'poster', label: 'Poster', group: 'Print', width: 1123, height: 1587, note: 'A3' },
  { id: 'flyer', label: 'Flyer', group: 'Print', width: 559, height: 794, note: 'A5' },
  { id: 'business-card', label: 'Business card', group: 'Print', width: 336, height: 192, note: '3.5 × 2 in' },
  { id: 'logo', label: 'Logo', group: 'Marketing', width: 500, height: 500 },
  { id: 'email-header', label: 'Email header', group: 'Marketing', width: 600, height: 200 },
  { id: 'desktop', label: 'Desktop wallpaper', group: 'Personal', width: 1920, height: 1080 },
];

export const FEATURED_PRESETS = ['ig-post', 'presentation', 'story', 'a4', 'poster', 'yt-thumb', 'logo', 'business-card'];

export function presetById(id: string) {
  return SIZE_PRESETS.find((p) => p.id === id);
}

export function describeSize(width: number, height: number) {
  const match = SIZE_PRESETS.find((p) => p.width === width && p.height === height);
  const px = `${Math.round(width)} × ${Math.round(height)} px`;
  return match?.note ? `${match.note}` : px;
}
