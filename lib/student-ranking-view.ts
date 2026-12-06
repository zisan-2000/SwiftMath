const PAGE_SIZE = 20;

export function studentRankingPage<T>(rows: readonly T[], value: string | undefined, ownIndex: number) {
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const requested = value && /^[1-9]\d*$/.test(value) ? Number(value) : 1;
  const page = Math.min(pageCount, requested);
  const start = (page - 1) * PAGE_SIZE;
  const visible = rows.slice(start, start + PAGE_SIZE);
  return {
    page,
    pageCount,
    visible,
    start,
    ownPage: ownIndex < 0 ? null : Math.floor(ownIndex / PAGE_SIZE) + 1,
  };
}
