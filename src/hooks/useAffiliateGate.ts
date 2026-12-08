import { useCallback } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getUserReferralSummary, normalizeReferralCode } from "@/api/referrals";
import { partner, publicEnvironment } from "@/config/partners";
import { useActiveAddress } from "@/hooks/useActiveAddress";
import { verifyAffiliateCode } from "@/hooks/useAffiliateCodeStatus";
import { useAffiliateGateStore } from "@/stores/affiliateGateStore";

export const AFFILIATE_SUMMARY_STALE_TIME_MS = 60_000;

/** Check referral status; opening orders request a fresh result by default. */
export async function verifyAffiliateReferral(queryClient: QueryClient, address: string, affiliateId: string, staleTime = 0): Promise<void> {
  if (!affiliateId) return;
  await verifyAffiliateCode(queryClient, affiliateId);
  try {
    const summary = await queryClient.fetchQuery({
      queryKey: ["referralSummary", partner.id, address],
      queryFn: ({ signal }) => getUserReferralSummary(partner.id, address, signal),
      staleTime,
    });
    if (normalizeReferralCode(summary.linkedCode?.code) === affiliateId) return;
  } catch {
    useAffiliateGateStore.getState().request(address);
    throw new Error("Unable to verify the affiliate referral code");
  }
  useAffiliateGateStore.getState().request(address);
  throw new Error("Join the affiliate referral code before trading");
}

export function useAffiliateGate(staleTime = 0) {
  const queryClient = useQueryClient();
  const address = useActiveAddress();
  return useCallback(async () => {
    const affiliateId = publicEnvironment.affiliateId;
    if (!affiliateId) return;
    if (!address) throw new Error("Sign in required");
    await verifyAffiliateReferral(queryClient, address, affiliateId, staleTime);
  }, [address, queryClient, staleTime]);
}
