export const formatCurrency = (value: number | string | null | undefined): string => {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
};

export const formatPercent = (value: number | null | undefined): string => {
  const num = Number(value ?? 0);
  return `${(Number.isFinite(num) ? num * 100 : 0).toFixed(2)}%`;
};

export const safeNumber = (value: number | string | null | undefined): number => {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? num : 0;
};
