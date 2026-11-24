export function parseCustomPointAmount(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const points = Number(value);
  return Number.isSafeInteger(points) && points > 0 ? points : null;
}
