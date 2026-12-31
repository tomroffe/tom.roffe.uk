'use client';

import { useSyncExternalStore } from 'react';
import { CV_STYLES as STYLES, type CvStyle } from '@/lib/cv-pdf';

export { STYLES, type CvStyle };

const STORAGE_KEY = 'cv-style';
const EVENT = 'cv-style-changed';

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

function getSnapshot(): CvStyle {
  const saved = localStorage.getItem(STORAGE_KEY) as CvStyle | null;
  return saved && STYLES.includes(saved) ? saved : 'modern';
}

const getServerSnapshot = (): CvStyle => 'modern';

function setStyle(style: CvStyle) {
  localStorage.setItem(STORAGE_KEY, style);
  window.dispatchEvent(new Event(EVENT));
}

export function useCvStyle(): [CvStyle, (s: CvStyle) => void] {
  const style = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return [style, setStyle];
}
