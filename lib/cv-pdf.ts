export const CV_STYLES = ["modern", "professional", "simple"] as const;
export type CvStyle = (typeof CV_STYLES)[number];

export const MAX_PDF_BYTES = 5 * 1024 * 1024;

export const isCvStyle = (value: unknown): value is CvStyle =>
  CV_STYLES.includes(value as CvStyle);

export const isPdf = (data: Uint8Array) =>
  String.fromCharCode(...data.subarray(0, 5)) === "%PDF-";
