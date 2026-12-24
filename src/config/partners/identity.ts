/** Backend identity used for discovery, requests and signing. */
export const PARTNER_ID = 'global';

export function perpsPlatformUrl(dexId: string) {
  const params = new URLSearchParams({ id: dexId, product: "perps" });
  return `https://launch.orbs.network/platforms?${params}`;
}
