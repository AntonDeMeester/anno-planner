export function publicAssetUrl(path: string, base = import.meta.env.BASE_URL): string {
  const baseUrl = base.endsWith("/") ? base : `${base}/`;
  const assetPath = path.startsWith("/") ? path.slice(1) : path;

  return `${baseUrl}${assetPath}`;
}
