import { useState } from "react";
import { useTranslation } from "@/hooks/useSafeTranslation";
import { partner, publicEnvironment } from "@/config/partners";
import { Trans } from "react-i18next";
import type { TermsReferralState } from "@/hooks/useTermsReferral";
import { useDexRegistrationNotice } from "@/hooks/useAffiliateCodeStatus";
import { DexUrlNotice } from "./DexUrlNotice";
import { Checkbox } from "./ui/checkbox";
import { Button } from "./ui/button";
import { DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";

function PolicyLink({ href, children }: { href: string; children: string }) {
  const url = href.trim();
  if (!url) return <span>{children}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="text-content"
    >
      {children}
    </a>
  );
}

interface TermsAcceptanceFormProps {
  accepted: boolean;
  referral: TermsReferralState;
  code: string;
  switchChainName?: string;
  pending: boolean;
  disabled: boolean;
  onSubmit: () => void;
  onDismiss: () => void;
  onSkipReferral?: () => void;
}

export function TermsAcceptanceForm({
  accepted, referral, code, switchChainName, pending, disabled,
  onSubmit, onDismiss, onSkipReferral,
}: TermsAcceptanceFormProps) {
  const { t } = useTranslation();
  const { builderDexId } = useDexRegistrationNotice();
  const [termsChecked, setTermsChecked] = useState(accepted);
  const [cookiesChecked, setCookiesChecked] = useState(accepted);
  function getNotice() {
    switch (referral.status) {
      case "error": return t("Unable to verify the referral code. Please retry.");
      case "mismatch": return t("This account is linked to {{linkedCode}}. Opening trades requires {{code}}.",
        { linkedCode: referral.linkedCode, code });
      case "linked": return t("Your wallet is linked to {{code}}.", { code: referral.linkedCode });
      case "unlinked":
        if (publicEnvironment.affiliateId) return null;
        return <Trans i18nKey="Sign a message linking your wallet to referral code {{code}}." values={{ code }} />;
    }
  }

  const notice = getNotice();
  const lookupFailed = referral.status === "error";
  function actionLabel() {
    if (lookupFailed) return t("Retry");
    if (switchChainName) return `${t("Switch to")} ${switchChainName}`;
    if (referral.status === "unlinked") return t("Sign");
    return accepted ? t("Continue") : t("Accept");
  }

  return (
    <DialogContent
      showCloseButton={false}
      onEscapeKeyDown={(event) => { if (!accepted || pending) event.preventDefault(); }}
      onInteractOutside={(event) => { if (!accepted || pending) event.preventDefault(); }}
      className="w-[min(calc(100vw-32px),560px)] max-h-[calc(100dvh-32px)] max-w-none overflow-y-auto overscroll-contain rounded-xl px-5 py-6 outline-none focus:outline-none focus-visible:outline-none sm:px-8 sm:py-8"
    >
      <div className="space-y-6">
        <div className="space-y-2 text-center">
          <DialogTitle>
            {t("Terms of Use, Privacy Policy, and Cookie Policy")}
          </DialogTitle>
          <DialogDescription>
            {accepted ? t("Terms accepted") : t("To proceed, review and accept the following:")}
          </DialogDescription>
        </div>

        <div className="space-y-4 text-[13px] font-medium leading-relaxed text-content-secondary sm:text-[14px]">
          <label className="flex items-start gap-3">
            <Checkbox
              aria-label={t("Accept Terms of Use and Privacy Policy")}
              checked={termsChecked}
              onCheckedChange={(checked) => setTermsChecked(checked === true)}
              disabled={accepted || pending}
              className="relative top-1"
            />
            <span>
              {t("You acknowledge that you have read, understood, and agreed to the")}{" "}
              <PolicyLink href={partner.policyUrls.termsOfUse}>
                {t("Terms of Use")}
              </PolicyLink>{" "}
              {t("and")}{" "}
              <PolicyLink href={partner.policyUrls.privacyPolicy}>
                {t("Privacy Policy")}
              </PolicyLink>
              .
            </span>
          </label>

          <label className="flex items-start gap-3">
            <Checkbox
              aria-label={t("Accept Cookie Policy")}
              checked={cookiesChecked}
              onCheckedChange={(checked) => setCookiesChecked(checked === true)}
              disabled={accepted || pending}
              className="relative top-1"
            />
            <span>
              {t("This site uses cookies to ensure the best user experience. These cookies are strictly necessary or essential for optimal functionality. By using this site, you agree to the cookie policy.")}
            </span>
          </label>
        </div>

        {builderDexId && <DexUrlNotice dexId={builderDexId} />}
        {notice && (
          <div aria-live="polite" className="break-words text-sm text-content-secondary">
            {notice}
          </div>
        )}
        {onSkipReferral && (
          <Button variant="ghost" onClick={onSkipReferral} disabled={pending}>
            {t("Skip referral")}
          </Button>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onDismiss}
            disabled={pending}
          >
            {accepted ? t("Cancel") : t("Decline")}
          </Button>
          <Button
            type="button"
            onClick={onSubmit}
            loading={pending}
            disabled={disabled || referral.status === "loading" || (!lookupFailed && (!termsChecked || !cookiesChecked))}
          >
            {actionLabel()}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
