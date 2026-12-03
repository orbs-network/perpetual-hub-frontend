import { Trans } from "react-i18next";
import { partner } from "@/config/partners";
import { Gift } from "lucide-react";
import { useTranslation } from "@/hooks/useSafeTranslation";
import { Button } from "@/components/ui/button";
import { useIsWalletChainResolving } from "@/hooks/useSupportedChainId";
import { useSwitchToSupportedChain } from "@/hooks/useSwitchToSupportedChain";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";

interface ReferralJoinModalProps {
  code: string;
  isJoining?: boolean;
  isConnected: boolean;
  affiliateRequired?: boolean;
  affiliateMismatch?: boolean;
  referralError?: boolean;
  onRetry?: () => void;
  linkedCode?: string;
  onJoin?: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export function ReferralJoinModal({
  code,
  isJoining = false,
  isConnected,
  affiliateRequired = false,
  affiliateMismatch = false,
  referralError = false,
  onRetry,
  linkedCode,
  onJoin,
  onOpenChange,
  open,
}: ReferralJoinModalProps) {
  const { t } = useTranslation();
  const isResolvingChain = useIsWalletChainResolving();
  const {
    isSwitching,
    shouldSwitchChain,
    switchChainName,
    switchToSupportedChain,
  } = useSwitchToSupportedChain();
  const isBusy = isJoining || isResolvingChain || isSwitching;
  const isAlreadyLinked = !!linkedCode;

  const handleJoin = () => {
    if (referralError) {
      onRetry?.();
      return;
    }
    if (!isConnected) {
      onJoin?.();
      return;
    }
    if (isResolvingChain) return;
    if (shouldSwitchChain) {
      void switchToSupportedChain();
      return;
    }
    onJoin?.();
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent>
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>
            {isAlreadyLinked
              ? t("Referral Code")
              : affiliateRequired ? t("Confirm trading partner") : t("Join Now")}
          </ResponsiveModalTitle>
          <ResponsiveModalDescription className="break-words text-center">
            {referralError
              ? t("Unable to verify the referral code. Please retry.")
              : affiliateMismatch
                ? t("This account is linked to {{linkedCode}}. Opening trades requires {{code}}.", { linkedCode, code })
                : isAlreadyLinked
              ? t("You are using the code: {{code}}", { code: linkedCode })
              : affiliateRequired
                ? (
                  <Trans
                    i18nKey="To trade on {{appName}}, sign a message linking your wallet to referral code {{code}}."
                    values={{ appName: partner.name, code }}
                  />
                )
                : t("Confirm This Referral Code For Your Account.")}
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>
        {!affiliateRequired && !isConnected && !isAlreadyLinked ? (
          <p className="text-center text-sm font-semibold text-content">
            {t("Join With Code: {{code}}", { code })}
          </p>
        ) : null}
        {!isAlreadyLinked || referralError ? (
          <ResponsiveModalFooter>
            <Button
              type="button"
              className="w-full"
              loading={isBusy}
              onClick={handleJoin}
            >
              {referralError
                ? t("Retry")
                : !isConnected
                ? t("Connect")
                : isResolvingChain
                  ? t("Checking Network")
                : shouldSwitchChain
                  ? `${t("Switch to")} ${switchChainName}`
                  : affiliateRequired
                    ? t("Sign to link wallet")
                    : (
                      <>
                        <Gift size={15} />
                        {t("Join With Code: {{code}}", { code })}
                      </>
                    )}
            </Button>
          </ResponsiveModalFooter>
        ) : null}
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
