
export const MAX_VIDEO_SIZE_BYTES =
  100 * 1024 * 1024;

export const VIDEO_METADATA_TIMEOUT_MS =
  15_000;

export const SUPPORTED_VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
] as const;

export const SUPPORTED_VIDEO_EXTENSIONS = [
  '.mp4',
  '.mov',
  '.webm',
] as const;

export const VIDEO_MIME_BY_EXTENSION:
  Readonly<Record<string, string>> = {
    '.mp4': 'video/mp4',
    '.mov': 'video/quicktime',
    '.webm': 'video/webm',
  };

export const VIDEO_FILE_ACCEPT = [
  ...SUPPORTED_VIDEO_MIME_TYPES,
  ...SUPPORTED_VIDEO_EXTENSIONS,
].join(',');
