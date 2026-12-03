import { useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import { CheckCircle, Clock3 } from 'lucide-react';
import { getThemeColorScheme } from '@/config/partners';
import { useAppliedThemeColors } from '@/hooks/useAppliedThemeColors';
import { useTranslation } from '@/hooks/useSafeTranslation';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useAffiliateCodeStatus } from '@/hooks/useAffiliateCodeStatus';
import { isPartnerApprovalPending } from '@/config/partners/availability';

const AVAILABILITY_TOASTER_ID = 'partner-availability';

export function ToastContainer() {
  const theme = useAppliedThemeColors();
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const pending = isPartnerApprovalPending() && !isMobile;
  const { status: affiliateStatus, refetch: retryAffiliate } = useAffiliateCodeStatus();
  useEffect(() => {
    if (affiliateStatus === "pending") {
      toast.warning(t("Affiliate ID is pending. Trading will be available when it is registered."),
        { id: "affiliate-status", duration: 10000 });
    } else if (affiliateStatus === "error") {
      toast.error(t("Unable to verify the affiliate ID. Please retry."), {
        id: "affiliate-status", duration: 10000,
        action: { label: t("Retry"), onClick: () => { void retryAffiliate(); } },
      });
    } else {
      toast.dismiss("affiliate-status");
    }
  }, [affiliateStatus, retryAffiliate, t]);
  useEffect(() => {
    if (!pending) return;
    const id = toast.message(t('This app will be available soon'), {
      toasterId: AVAILABILITY_TOASTER_ID,
      icon: <Clock3 aria-hidden="true" size={18} className="text-accent-primary" />,
      description: t('Trading is not available yet.'),
      duration: Infinity,
      dismissible: false,
      closeButton: false,
    });
    return () => { toast.dismiss(id); };
  }, [pending, t]);

  const toastOptions = {
    style: {
      background: 'rgb(var(--color-surface))',
      border: '1px solid rgb(var(--color-edge))',
      color: 'rgb(var(--color-content))',
      fontSize: '13px',
    },
    className: 'font-sans app-toast',
  };
  return (
    <>
      {pending && <Toaster
        id={AVAILABILITY_TOASTER_ID}
        className='max-w-[calc(100vw-32px)]'
        position='top-right'
        offset={{ top: 68, right: 24 }}
        mobileOffset={{ top: 73, left: 16, right: 16 }}
        theme={getThemeColorScheme(theme)}
        toastOptions={{ ...toastOptions, style: { ...toastOptions.style, left: 'auto' } }}
      />}
      <Toaster
        position='bottom-right'
        theme={getThemeColorScheme(theme)}
        toastOptions={toastOptions}
        icons={{
          success: (
            <CheckCircle
              size={16}
              strokeWidth={2}
              fill="none"
              style={{ color: 'rgb(var(--color-up))' }}
            />
          ),
        }}
        gap={8}
        visibleToasts={1}
      />
    </>
  );
}
