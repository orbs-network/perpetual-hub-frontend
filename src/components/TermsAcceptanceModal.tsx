import { useLayoutEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type { Address } from "viem";
import { useAccount } from "wagmi";
import { normalizeReferralCode } from "@/api/referrals";
import { publicEnvironment } from "@/config/partners";
import { useAffiliateCodeStatus } from "@/hooks/useAffiliateCodeStatus";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentPartnerChain } from "@/hooks/useCurrentPartnerChain";
import { useTranslation } from "@/hooks/useSafeTranslation";
import { useSwitchToSupportedChain } from "@/hooks/useSwitchToSupportedChain";
import { useTermsReferral } from "@/hooks/useTermsReferral";
import { useAffiliateGateStore } from "@/stores/affiliateGateStore";
import { hasAcceptedTermsInState, useFirstInteractionStore } from "@/stores/firstInteractionStore";
import { TermsAcceptanceForm } from "./TermsAcceptanceForm";
import { Dialog } from "./ui/dialog";

export function TermsAcceptanceModal() {
  const { address, status } = useAccount();
  const { chainId } = useCurrentPartnerChain();
  const { registrationSatisfied } = useAffiliateCodeStatus();
  const location = useLocation();
  if (!address || status !== "connected" || !registrationSatisfied) return null;

  const urlCode = normalizeReferralCode(new URLSearchParams(location.search).get("ref"));
  const code = publicEnvironment.affiliateId || (/^[A-Z0-9_-]{1,30}$/.test(urlCode) ? urlCode : "");
  return <WalletTerms key={`${address}:${chainId}:${code}`} address={address} code={code} chainId={chainId} />;
}

function WalletTerms({ address, code, chainId }: { address: Address; code: string; chainId: number }) {
  const { t } = useTranslation();
  const { chainId: walletChainId } = useAccount();
  const { logout, isDisconnecting } = useAuth();
  const { isSwitching, shouldSwitchChain, switchChainName, switchToSupportedChain } = useSwitchToSupportedChain();
  const accepted = useFirstInteractionStore((s) => hasAcceptedTermsInState(s.termsAcceptances, address));
  const gateRequested = useAffiliateGateStore((s) => s.requestedFor === address.toLowerCase());
  const referral = useTermsReferral(address, code);
  const urlReferral = !!code && !publicEnvironment.affiliateId;
  const navigate = useNavigate();
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      const gate = useAffiliateGateStore.getState();
      if (gate.requestedFor === address.toLowerCase()) gate.dismiss();
    };
  }, [address]);

  const open = !accepted || gateRequested || urlReferral;
  const clearUrlReferral = () => {
    if (!urlReferral) return;
    const url = new URL(window.location.href);
    if (normalizeReferralCode(url.searchParams.get("ref")) !== code) return;
    url.searchParams.delete("ref");
    navigate({ pathname: url.pathname, search: url.search, hash: url.hash }, { replace: true });
  };

  const dismiss = () => {
    if (gateRequested) useAffiliateGateStore.getState().dismiss();
    if (accepted) clearUrlReferral();
    else void logout();
  };
  const submit = useMutation({
    mutationFn: async () => {
      if (referral.status === "unlinked") {
        await referral.signAndLink(chainId, () => active.current);
      }
      return referral.status;
    },
    onSuccess: (submittedStatus) => {
      if (!active.current) return;
      if (!accepted) {
        useFirstInteractionStore.getState().markTermsAccepted({ address, timestamp: Date.now() });
        toast.success(t("Terms accepted"));
      } else if (submittedStatus === "unlinked") {
        toast.success(t("Referral Code Linked"));
      }
      clearUrlReferral();
      if (gateRequested) {
        const gate = useAffiliateGateStore.getState();
        if (submittedStatus === "unlinked" || submittedStatus === "linked") gate.complete();
        else gate.dismiss();
      }
    },
    onError: (error) => {
      if (active.current && error.message !== "Affiliate referral code is pending") {
        toast.error(t("Failed To Link Code"));
      }
    },
  });

  const needsLink = referral.status === "unlinked";
  const lookupFailed = referral.status === "error";
  const busy = submit.isPending || isSwitching || isDisconnecting;
  const switchBeforeSigning = needsLink && shouldSwitchChain;
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && accepted && !busy) dismiss(); }}>
      {open && <TermsAcceptanceForm
        accepted={accepted}
        referral={referral}
        code={code}
        switchChainName={switchBeforeSigning ? switchChainName : undefined}
        pending={busy}
        disabled={(lookupFailed && referral.retrying) || (needsLink && !walletChainId)}
        onSubmit={() => {
          if (lookupFailed) referral.retry();
          else if (switchBeforeSigning) void switchToSupportedChain();
          else submit.mutate();
        }}
        onDismiss={dismiss}
        onSkipReferral={urlReferral && !accepted && referral.status !== "linked" ? clearUrlReferral : undefined}
      />}
    </Dialog>
  );
}
