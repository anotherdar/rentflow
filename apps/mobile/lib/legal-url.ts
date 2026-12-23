export function legalPageUrl(
  base: string,
  page: 'terms' | 'privacy',
  lang: 'es' | 'en',
) {
  return `${base.replace(/\/$/, '')}/${page}?embed=1&lang=${lang}`;
}
