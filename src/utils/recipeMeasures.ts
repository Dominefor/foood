export function formatScaledNumber(num: number): string {
  const rounded = Math.round(num * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 0.05) {
    return String(Math.round(rounded));
  }
  return String(rounded).replace('.', ',');
}

export function scaleHouseholdMeasure(measure: string, factor: number): string {
  if (Math.abs(factor - 1) < 0.01) return measure;

  // Replace leading fractions like 1/2, 1/3, 1/4 or decimals/integers
  const fractionRegex = /(\d+)\s*\/\s*(\d+)/g;
  let updated = measure.replace(fractionRegex, (_, a, b) => {
    const val = (Number(a) / Number(b)) * factor;
    return formatScaledNumber(val);
  });

  // If no fraction was replaced, scale standalone numbers carefully
  if (updated === measure) {
    updated = measure.replace(/(\d+(?:[.,]\d+)?)/g, (match) => {
      const n = Number(match.replace(',', '.'));
      if (Number.isNaN(n)) return match;
      return formatScaledNumber(n * factor);
    });
  }

  return updated;
}

export function getPortionsLabelRu(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} порция`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} порции`;
  return `${n} порций`;
}
