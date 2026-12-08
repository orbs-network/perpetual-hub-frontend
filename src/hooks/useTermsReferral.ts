import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useConfig } from "wagmi";
import { getAccount, signTypedData } from "wagmi/actions";
import type { Address } from "viem";
import { getUserReferralSummary, linkReferralCode, normalizeReferralCode } from "@/api/referrals";
import { partner, publicEnvironment } from "@/config/partners";
import { getWalletConnectionVersion } from "@/lib/walletDisconnect";
import { buildLinkReferralCodeTypedData } from "@/utils/signing";
import { useAffiliateCodeStatus, verifyAffiliateCode } from "./useAffiliateCodeStatus";
import { AFFILIATE_SUMMARY_STALE_TIME_MS } from "./useAffiliateGate";

export interface TermsReferralState {
  status: "none" | "loading" | "pending" | "error" | "linked" | "mismatch" | "unlinked";
  linkedCode: string;
}

export function useTermsReferral(address: Address, code: string) {
  const config = useConfig();
  const queryClient = useQueryClient();
  const affiliate = useAffiliateCodeStatus();
  const summaryKey = ["referralSummary", partner.id, address] as const;
  const summary = useQuery({
    queryKey: summaryKey,
    queryFn: ({ signal }) => getUserReferralSummary(partner.id, address, signal),
    enabled: !!code,
    staleTime: AFFILIATE_SUMMARY_STALE_TIME_MS,
    retry: 1,
  });

  const linkedCode = normalizeReferralCode(summary.data?.linkedCode?.code);
  function getStatus(): TermsReferralState["status"] {
    if (!code) return "none";
    if (affiliate.status === "pending") return "pending";
    if (affiliate.status === "error" || summary.isError) return "error";
    if (affiliate.status === "checking" || !summary.isSuccess) return "loading";
    if (!linkedCode) return "unlinked";
    if (publicEnvironment.affiliateId && linkedCode !== code) return "mismatch";
    return "linked";
  }

  async function signAndLink(chainId: number, isCurrent: () => boolean) {
    const version = getWalletConnectionVersion();
    function assertCurrentWallet() {
      const account = getAccount(config);
      if (!isCurrent() || !account.isConnected || account.address !== address ||
          account.chainId !== chainId || version !== getWalletConnectionVersion()) {
        throw new Error("Wallet changed while linking referral");
      }
    }

    await verifyAffiliateCode(queryClient, publicEnvironment.affiliateId, 0);
    assertCurrentWallet();
    const timestamp = Date.now();
    const signature = await signTypedData(config, {
      ...buildLinkReferralCodeTypedData({
        user: address, partnerId: partner.id, code, timestamp: BigInt(timestamp), chainId,
      }),
      account: address,
    });
    assertCurrentWallet();
    try {
      await linkReferralCode({ partnerId: partner.id, user: address, code, timestamp, signature });
    } finally {
      // A lost response can still mean the backend recorded the link.
      void queryClient.invalidateQueries({ queryKey: summaryKey });
    }
    assertCurrentWallet();
  }

  function retry() {
    if (affiliate.status === "error") void affiliate.refetch();
    void summary.refetch();
  }

  return { status: getStatus(), linkedCode, signAndLink, retry, retrying: summary.isFetching } as const;
}
