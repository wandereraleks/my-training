export function isValidWorkoutDate(
  value: string,
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00.000Z`,
  );

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function assertValidWorkoutDate(
  value: string,
): void {
  if (!isValidWorkoutDate(value)) {
    throw new Error(
      'Указана некорректная дата тренировки.',
    );
  }
}

export function getLocalWorkoutDate(
  date: Date = new Date(),
): string {
  const year = String(
    date.getFullYear(),
  ).padStart(4, '0');

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, '0');

  const day = String(
    date.getDate(),
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
