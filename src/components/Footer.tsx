import { useEffect, useRef } from "react";
import { useTranslation } from "@/hooks/useSafeTranslation";
import { getThemeColorScheme, partner, publicEnvironment } from "@/config/partners";
import { useAppliedThemeColors } from "@/hooks/useAppliedThemeColors";

function Footer() {
  const { t } = useTranslation();
  const theme = useAppliedThemeColors();
  const footer = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = footer.current;
    if (!node) return;
    const style = document.documentElement.style;
    const resize = new ResizeObserver(() => {
      style.setProperty("--footer-clearance", `${node.offsetHeight + 12}px`);
    });
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) resize.observe(node);
      else {
        resize.unobserve(node);
        style.removeProperty("--footer-clearance");
      }
    });
    observer.observe(node);
    return () => {
      resize.disconnect();
      observer.disconnect();
      style.removeProperty("--footer-clearance");
    };
  }, []);
  return (
    <footer ref={footer} className="flex flex-col safe-bottom bg-base text-[12px] text-content flex-shrink-0 mt-auto pt-8 w-full">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 w-full border-t border-edge px-4 py-3 md:gap-x-5 md:py-1.5">
        {publicEnvironment.builderName && (
          <p className="text-left whitespace-pre-wrap [overflow-wrap:anywhere]">
            Operated by: {publicEnvironment.builderName}
          </p>
        )}
        <a
          href="https://www.orbs.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="col-start-2 row-start-1 flex items-center gap-1.5 hover:text-content transition-colors"
        >
          <span>{t("Powered by")}</span>
          <img
            src="/orbs-white-logo.svg"
            alt="Orbs"
            className={getThemeColorScheme(theme) === "light" ? "h-4 w-auto brightness-0" : "h-4 w-auto"}
          />
        </a>
        <nav className="col-start-3 row-start-1 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
          <a
            href={partner.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-content transition-colors"
          >
            {t("Docs")}
          </a>
          <a
            href={partner.supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-content transition-colors"
          >
            {t("Support")}
          </a>
          {partner.policyUrls.termsOfUse.trim() ? (
            <a
              href={partner.policyUrls.termsOfUse.trim()}
              className="hover:text-content transition-colors"
            >
              {t("Terms")}
            </a>
          ) : null}
          {partner.policyUrls.privacyPolicy.trim() ? (
            <a
              href={partner.policyUrls.privacyPolicy.trim()}
              className="hover:text-content transition-colors"
            >
              {t("Privacy Policy")}
            </a>
          ) : null}
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
