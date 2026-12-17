import React, { useEffect, type ReactNode } from "react";
import { useLocation } from "@docusaurus/router";
import ContactWidget from "../components/ContactWidget";
import { PortfolioTerminal } from "../components/PortfolioTerminal";
import profile from "../../static/profile.json";
import topics from "../data/topics.json";
import { mentoringServices, topmateServiceUrl } from "../data/mentoring";
import { registerWebMcp } from "../utils/webmcp";
import {
  trackPortfolioClick,
  trackPortfolioEvent,
} from "../utils/portfolio-analytics";

export default function Root({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, "");

  useEffect(() => {
    if (!window.isSecureContext || !document.modelContext) return;
    return registerWebMcp(document.modelContext, {
      origin: window.location.origin,
      profile,
      topics: topics.map(({ slug }) => slug),
      mentoringOptions: mentoringServices.map(
        ({ id, name, format, duration, description, audience, takeaway }) => ({
          name,
          format,
          duration,
          description,
          audience,
          takeaway,
          bookingUrl: topmateServiceUrl(id),
        }),
      ),
      fetch: window.fetch.bind(window),
    });
  }, []);

  useEffect(() => {
    if (path === "/career") trackPortfolioEvent({ name: "career_view" });
    if (path === "/mentored") trackPortfolioEvent({ name: "mentoring_view" });
  }, [path]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a")
          : null;
      if (link) trackPortfolioClick(link.dataset);
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return (
    <>
      {children}
      <PortfolioTerminal />
      {path !== "/hire-me" && <ContactWidget />}
    </>
  );
}
