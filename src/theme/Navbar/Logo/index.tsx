import React from "react";
import Link from "@docusaurus/Link";
import useBaseUrl from "@docusaurus/useBaseUrl";
import { useThemeConfig } from "@docusaurus/theme-common";
import ThemedImage from "@theme/ThemedImage";

export default function NavbarLogo(): JSX.Element {
  const { navbar } = useThemeConfig();
  const { logo } = navbar;
  const href = useBaseUrl(logo?.href ?? "/");
  const light = useBaseUrl(logo?.src ?? "/");
  const dark = useBaseUrl(logo?.srcDark ?? logo?.src ?? "/");

  return (
    <Link className="navbar__brand" to={href} target={logo?.target}>
      {logo && (
        <div className="navbar__logo">
          <ThemedImage
            sources={{ light, dark }}
            alt={logo.alt ?? ""}
            width={logo.width ?? 36}
            height={logo.height ?? 36}
            style={logo.style}
            className={logo.className}
          />
        </div>
      )}
      <span className="navbar-brand-copy">
        <b className="navbar__title text--truncate">{navbar.title}</b>
        <span className="navbar-brand-tagline">DevEx. Agents. Product.</span>
      </span>
    </Link>
  );
}
