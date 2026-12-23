import { useTranslation } from "@/hooks/useSafeTranslation";
import { cn } from "@/lib/utils";
import { Button, type ButtonProps } from "./ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";

export function PendingTradingButton({ className, variant }: Pick<ButtonProps, "className" | "variant">) {
  const { t } = useTranslation();

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className={cn("inline-flex cursor-not-allowed rounded-lg", className)}>
            <Button type="button" disabled variant={variant} className="w-full py-2 text-sm font-bold">
              {t("Enable Trading")}
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>{t("Trading will be available soon once dex will be approved.")}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
