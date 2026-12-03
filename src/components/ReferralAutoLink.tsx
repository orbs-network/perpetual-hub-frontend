import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAccount, useSignTypedData } from "wagmi";
import {
  getUserReferralSummary,
  linkReferralCode,
  normalizePartnerId,
  normalizeReferralCode,
} from "@/api/referrals";
import { partner, publicEnvironment } from "@/config/partners";
import { useAuth } from "@/hooks/useAuth";
import { verifyAffiliateCode } from "@/hooks/useAffiliateCodeStatus";
import { AFFILIATE_SUMMARY_STALE_TIME_MS } from "@/hooks/useAffiliateGate";
import { useAffiliateGateStore } from "@/stores/affiliateGateStore";
import {
  hasAcceptedTermsInState,
  useFirstInteractionStore,
} from "@/stores/firstInteractionStore";
import { useTranslation } from "@/hooks/useSafeTranslation";
import { useCurrentPartnerChain } from "@/hooks/useCurrentPartnerChain";
import { useLatestRef } from "@/hooks/useLatestRef";
import { buildLinkReferralCodeTypedData } from "@/utils/signing";
import { ReferralJoinModal } from "./referral/ReferralJoinModal";

const REFERRAL_CODE_RE = /^[A-Z0-9_-]{1,30}$/;
const REFERRAL_QUERY_PARAM = "ref";

function useReferralCodeParam() {
  const location = useLocation();
  return useMemo(() => {
    const params = new URLSearchParams(location.search);
    const code = normalizeReferralCode(params.get(REFERRAL_QUERY_PARAM) ?? "");
    return REFERRAL_CODE_RE.test(code) ? code : "";
  }, [location.search]);
}

function stripReferralCodeParam(search: string) {
  const params = new URLSearchParams(search);
  if (!params.has(REFERRAL_QUERY_PARAM)) return search;

  params.delete(REFERRAL_QUERY_PARAM);
  const nextSearch = params.toString();
  return nextSearch ? `?${nextSearch}` : "";
}

export function ReferralAutoLink() {
  const { t } = useTranslation();
  const { address, isConnected } = useAccount();
  const { connect } = useAuth();
  const { signTypedDataAsync } = useSignTypedData();
  const { chainId } = useCurrentPartnerChain();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dismissedPromptKeys, setDismissedPromptKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const referralCode = useReferralCodeParam();
  const code = publicEnvironment.affiliateId || referralCode;
  const gateRequested = useAffiliateGateStore((state) => state.requested);
  const dismissGate = useAffiliateGateStore((state) => state.dismiss);
  const completeGate = useAffiliateGateStore((state) => state.complete);
  const partnerId = normalizePartnerId(partner.id);
  const walletAddress = address;
  const walletAddressRef = useLatestRef(walletAddress);
  const hasAcceptedTerms = useFirstInteractionStore((state) =>
    hasAcceptedTermsInState(state.termsAcceptances, walletAddress),
  );
  const clearReferralCodeParam = useCallback(() => {
    const nextSearch = stripReferralCodeParam(location.search);
    if (nextSearch === location.search) return;

    navigate(
      {
        pathname: location.pathname,
        search: nextSearch,
        hash: location.hash,
      },
      { replace: true },
    );
  }, [location.hash, location.pathname, location.search, navigate]);

  const { data: referralSummary, isSuccess: hasReferralSummary, isError: referralError, refetch: refetchReferral, isFetching: isReferralSummaryFetching } =
    useQuery({
      queryKey: ["referralSummary", partnerId, walletAddress],
      queryFn: ({ signal }) =>
        getUserReferralSummary(partnerId, walletAddress!, signal),
      enabled: !!walletAddress && !!code,
      staleTime: AFFILIATE_SUMMARY_STALE_TIME_MS,
      retry: 1,
    });

  const { mutate: linkCode, isPending } = useMutation({
    mutationFn: async ({ targetCode }: { targetCode: string; source: "url" | "affiliate" }) => {
      if (!walletAddress || !targetCode) {
        throw new Error(t("Wallet or referral code is not ready"));
      }
      if (publicEnvironment.affiliateId) {
        await verifyAffiliateCode(queryClient, publicEnvironment.affiliateId, 0);
      }
      const timestamp = Date.now();
      const signature = await signTypedDataAsync(
        buildLinkReferralCodeTypedData({
          user: walletAddress,
          partnerId,
          code: targetCode,
          timestamp: BigInt(timestamp),
          chainId,
        }),
      );
      if (walletAddressRef.current?.toLowerCase() !== walletAddress.toLowerCase()) {
        throw new Error(t("Wallet Changed While Signing Referral"));
      }
      await linkReferralCode({
        partnerId,
        user: walletAddress,
        code: targetCode,
        timestamp,
        signature,
      });
    },
    onSuccess: (_data, { targetCode, source }) => {
      queryClient.invalidateQueries({
        queryKey: ["referralSummary", partnerId, walletAddress],
      });
      setDismissedPromptKeys((previous) => new Set(previous).add(`join:${partnerId}:${walletAddress!.toLowerCase()}:${targetCode}`));
      if (source === "url") clearReferralCodeParam();
      completeGate();
      toast.success(t("Referral Code Linked"));
    },
    onError: (error) => {
      if (error.message !== "Affiliate referral code is pending") {
        toast.error(t("Failed To Link Code"));
      }
    },
  });

  const guestAffiliateKey = `guest:${partnerId}:${publicEnvironment.affiliateId}`;
  const promptKey = walletAddress && code && hasAcceptedTerms
    ? `${partnerId}:${walletAddress.toLowerCase()}:${code}` : "";
  const joinDismissKey = promptKey ? `join:${promptKey}` : guestAffiliateKey;
  const linkedCode = referralSummary?.linkedCode?.code;
  const affiliateMismatch = !!publicEnvironment.affiliateId && !!linkedCode &&
    normalizeReferralCode(linkedCode) !== publicEnvironment.affiliateId;
  const affiliateLinked = !!publicEnvironment.affiliateId && !!linkedCode && !affiliateMismatch;
  const showConnectedPrompt = !!promptKey && isConnected &&
    (!isReferralSummaryFetching || hasReferralSummary) &&
    ((hasReferralSummary && (publicEnvironment.affiliateId ? !affiliateLinked : !!referralCode)) ||
      (!!publicEnvironment.affiliateId && referralError));
  const showJoinPrompt = showConnectedPrompt &&
    (publicEnvironment.affiliateId ? gateRequested : !dismissedPromptKeys.has(joinDismissKey));
  const handleOpenChange = (open: boolean) => {
    if (open || isPending) return;
    dismissGate();
    if (!publicEnvironment.affiliateId) clearReferralCodeParam();
    setDismissedPromptKeys((previous) => {
      const next = new Set(previous);
      next.add(joinDismissKey);
      if (publicEnvironment.affiliateId) next.add(guestAffiliateKey);
      return next;
    });
  };

  return (
    <ReferralJoinModal
      code={code}
      isJoining={isPending}
      isConnected={isConnected}
      linkedCode={linkedCode}
      affiliateRequired={!!publicEnvironment.affiliateId}
      affiliateMismatch={affiliateMismatch}
      referralError={referralError}
      onRetry={() => { void refetchReferral(); }}
      onJoin={() => {
        if (!isConnected) {
          connect();
          return;
        }
        linkCode({ targetCode: code, source: publicEnvironment.affiliateId ? "affiliate" : "url" });
      }}
      onOpenChange={handleOpenChange}
      open={showJoinPrompt}
    />
  );
}
