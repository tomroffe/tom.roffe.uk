'use client';

import { useSyncExternalStore } from 'react';

export const STYLES = ['modern', 'professional', 'simple'] as const;
export type CvStyle = (typeof STYLES)[number];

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
