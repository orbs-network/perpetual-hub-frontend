export interface PublicEnvironmentInput {
  readonly [key: string]: unknown;
  VITE_AFFILIATE_ID?: string;
  VITE_WALLETCONNECT_PROJECT_ID?: string;
}

export interface PublicEnvironment {
  affiliateId: string;
  walletConnectProjectId: string;
}

/** The same validated deployment inputs are used by Vite and browser startup. */
export function resolvePublicEnvironment(env: PublicEnvironmentInput): Readonly<PublicEnvironment> {
  const affiliateId = (env.VITE_AFFILIATE_ID ?? '').trim().toUpperCase();
  if (affiliateId && !/^[A-Z0-9_-]{1,30}$/.test(affiliateId)) {
    throw new Error('VITE_AFFILIATE_ID must be a referral code of up to 30 letters, numbers, underscores or hyphens.');
  }
  return Object.freeze({
    affiliateId,
    walletConnectProjectId: env.VITE_WALLETCONNECT_PROJECT_ID?.trim() || '',
  });
}
