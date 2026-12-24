import { perpsPlatformUrl } from "@/config/partners/identity";
import { useTranslation } from "@/hooks/useSafeTranslation";

export function DexUrlNotice({ dexId }: { dexId: string }) {
  const { t } = useTranslation();
  return (
    <a
      href={perpsPlatformUrl(dexId)}
      target="_blank"
      rel="noopener noreferrer"
      className="text-sm text-content underline underline-offset-2 hover:text-accent-primary"
    >
      {t("Add your DEX URL to activate Perps.")}
    </a>
  );
}
