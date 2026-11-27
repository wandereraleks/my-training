
export function formatFileSize(
  sizeBytes: number,
): string {
  if (
    !Number.isFinite(sizeBytes) ||
    sizeBytes < 0
  ) {
    return '—';
  }

  if (sizeBytes === 0) {
    return '0 Б';
  }

  const units = [
    'Б',
    'КБ',
    'МБ',
    'ГБ',
    'ТБ',
  ];

  const index = Math.min(
    Math.floor(
      Math.log(Math.max(1, sizeBytes)) /
        Math.log(1024),
    ),
    units.length - 1,
  );

  const value =
    sizeBytes / Math.pow(1024, index);

  return (
    value.toLocaleString('ru-RU', {
      maximumFractionDigits:
        index === 0 ? 0 : 1,
    }) +
    ' ' +
    units[index]
  );
}
