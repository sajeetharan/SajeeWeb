import React, { useEffect, useRef, useState } from "react";
import Link from "@docusaurus/Link";
import useBaseUrl from "@docusaurus/useBaseUrl";
import { awards, type Award } from "../data/awards";
import history from "../data/contribution-history.json";
import { profile } from "../data/profile";
import type { CareerWalkController, WalkMilestone } from "./careerWalkScene";
import styles from "./ContributionCareerWalk.module.scss";

type Chapter = WalkMilestone & { milestone: string; description: string };

const microsoftLogo = "career-microsoft.svg";
const roleStories: Record<
  number,
  Pick<Chapter, "color" | "description" | "hardware" | "logos" | "product">
> = {
  2011: {
    color: "#6cb6ff",
    hardware: { kind: "desktop", label: "Tower desktop with a CRT monitor" },
    logos: ["career-duo-world.png"],
    description:
      "I start out building full-stack SaaS products, then join Stack Overflow and begin answering questions in public.",
  },
  2016: {
    color: "#ffd166",
    hardware: { kind: "notebook", label: "Full-size development laptop" },
    logos: ["career-99x.svg"],
    description:
      "I lead enterprise engineering teams. 2017 becomes my busiest year on Stack Overflow, and the orange pillars peak.",
  },
  2019: {
    color: "#3fb4ff",
    hardware: { kind: "ultrabook", label: "Thin-and-light laptop" },
    logos: [microsoftLogo],
    description:
      "I help enterprise customers adopt Azure. My Stack Overflow answers taper off as GitHub activity climbs.",
  },
  2020: {
    color: "#c7b2ff",
    hardware: { kind: "workstation", label: "Dual-monitor workstation" },
    logos: [microsoftLogo, "career-cosmos-db.svg"],
    product: "Azure Cosmos DB",
    description:
      "I lead product for Azure Cosmos DB developer experience, bringing what I learned from answering developers' questions into the tools they use.",
  },
};

const chapters: Chapter[] = [
  ...[...profile.careerHistory].reverse().map((role, index, roles) => {
    const year = Number(role.period.split(" - ", 1)[0]);
    const story = roleStories[year];
    if (!story) throw new Error(`Missing career story for ${role.period}`);
    return {
      ...story,
      year,
      label: role.company,
      title: role.role,
      milestone:
        role.company === roles[index - 1]?.company
          ? `New role at ${role.company}`
          : `Joined ${role.company}`,
    };
  }),
  {
    year: 2026,
    label: "AI era",
    title: "Building with AI",
    milestone: "The AI era",
    color: "#79efd0",
    hardware: { kind: "ai", label: "AI-era development laptop" },
    description:
      "I now build with an AI pair programmer at my side. So far in 2026, I have made 1,877 GitHub contributions and posted no Stack Overflow answers.",
  },
];

const firstYear = chapters[0].year;
const lastYear = chapters[chapters.length - 1].year;
const latestYear = history.years[history.years.length - 1].year;

const awardsByYear = new Map<number, Award[]>();
for (const award of awards) {
  if (award.category !== "award" && award.id !== "stackoverflow") continue;
  const start = Number(award.year.split(" - ", 1)[0]);
  if (!Number.isInteger(start)) {
    throw new Error(`Missing a start year for career award ${award.id}`);
  }
  if (start < firstYear || start > lastYear) continue;
  const entries = awardsByYear.get(start) ?? [];
  entries.push(award);
  awardsByYear.set(start, entries);
}
const awardStops = Array.from(awardsByYear).sort(([a], [b]) => a - b);
const awardYears = awardStops.map(([year]) => year);
const awardLogos: Partial<Record<string, string>> = {
  gde: "career-award-gde.webp",
  mvp: "career-award-mvp.webp",
};

const number = new Intl.NumberFormat("en-US");

const format = (value: number | null) =>
  value === null ? "Not yet on platform" : number.format(value);

export default function ContributionCareerWalk({
  onExploreYear,
}: {
  onExploreYear?: (year: number) => void;
}): React.JSX.Element {
  const imageBase = useBaseUrl("/img/");
  const hostRef = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  const controller = useRef<CareerWalkController | null>(null);
  const [year, setYear] = useState(firstYear);
  const [playing, setPlaying] = useState(false);
  const [scene, setScene] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
      if (event.matches) setPlaying(false);
    };
    setReducedMotion(preference.matches);
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  const chapterIndex = chapters.reduce(
    (current, chapter, index) => (chapter.year <= year ? index : current),
    0,
  );
  const chapter = chapters[chapterIndex];
  const activity = history.years.find((row) => row.year === year);
  if (!activity) throw new Error(`Missing public activity for ${year}`);
  const yearAwards = awardsByYear.get(year);
  const atEnd = year === lastYear;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let autoplay: IntersectionObserver | null = null;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    import("./careerWalkScene")
      .then(({ createCareerWalk }) => {
        if (cancelled) return;
        controller.current = createCareerWalk(host, {
          milestones: chapters.map((item) => ({
            ...item,
            logos: item.logos?.map((file) => `${imageBase}${file}`),
          })),
          awardYears,
          years: history.years.map(({ year, answers, github }) => ({
            year,
            answers,
            github,
          })),
          personUrl: `${imageBase}career-walk-run.webp`,
          onYear: setYear,
          onEnd: () => setPlaying(false),
        });
        setScene("ready");
        if (reducedMotion) return;
        // Walk once, automatically, the first time the stage is mostly in view.
        autoplay = new IntersectionObserver(
          ([entry]) => {
            if (entry.intersectionRatio < 0.35) return;
            autoplay?.disconnect();
            if (interacted.current) return;
            controller.current?.play();
            setPlaying(true);
          },
          { threshold: 0.35 },
        );
        autoplay.observe(host);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.warn("The 3D career walk could not start.", error);
        setScene("fallback");
      });
    return () => {
      cancelled = true;
      autoplay?.disconnect();
      controller.current?.dispose();
      controller.current = null;
    };
  }, [imageBase]);

  // Without WebGL, the same story still steps through the years.
  useEffect(() => {
    if (scene !== "fallback" || !playing) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(lastYear, year + 1);
      setYear(next);
      if (next === lastYear) setPlaying(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [scene, playing, year]);

  function togglePlayback() {
    interacted.current = true;
    if (reducedMotion && !playing) {
      const destination = atEnd ? firstYear : lastYear;
      controller.current?.goTo(destination, true);
      setYear(destination);
      setPlaying(false);
      return;
    }
    if (playing) {
      controller.current?.pause();
      setPlaying(false);
      return;
    }
    if (atEnd && scene === "fallback") setYear(firstYear);
    controller.current?.play();
    setPlaying(true);
  }

  function jumpTo(next: number, instant?: boolean) {
    interacted.current = true;
    setPlaying(false);
    if (controller.current) controller.current.goTo(next, instant);
    else setYear(next);
  }

  const buttonLabel = playing
    ? "Pause timeline"
    : atEnd
      ? "Replay timeline"
      : reducedMotion
        ? `Skip to ${lastYear}`
        : year === firstYear
          ? "Play timeline"
          : "Continue timeline";

  return (
    <div className={styles.player}>
      <div className={styles.stage} data-scene={scene}>
        <div
          ref={hostRef}
          className={styles.canvasHost}
          role="img"
          aria-label="A cutout photo of Sajeetharan moves along a 2011 to 2026 career path in a running animation, passing company gates, illustrative period-inspired computers, and gold award markers. Orange pillars show yearly Stack Overflow answers, and green pillars show yearly GitHub contributions."
        />
        {scene !== "ready" && (
          <p className={styles.sceneStatus}>
            {scene === "loading"
              ? "Loading the career timeline..."
              : "3D timeline unavailable. The numbers below still play through each year."}
          </p>
        )}
        <div className={styles.hud} aria-hidden="true">
          <div className={styles.yearBlock}>
            <span className={styles.bigYear}>{year}</span>
            <span style={{ color: chapter.color }}>{chapter.label}</span>
          </div>
          <ul className={styles.legend}>
            <li data-kind="answer">
              <strong>
                {activity.answers === null
                  ? "-"
                  : number.format(activity.answers)}
              </strong>
              Stack Overflow answers
            </li>
            <li data-kind="build">
              <strong>
                {activity.github === null
                  ? "-"
                  : number.format(activity.github)}
              </strong>
              GitHub contributions
            </li>
          </ul>
        </div>
        {yearAwards && (
          <div className={styles.awardReveal} key={year}>
            <p>{year} / Awards &amp; recognition</p>
            <ul aria-label={`Awards and recognition in ${year}`}>
              {yearAwards.map((award) => {
                const logo = awardLogos[award.id];
                return (
                  <li key={award.id}>
                    {logo ? (
                      <img
                        src={`${imageBase}${logo}`}
                        alt=""
                        width="44"
                        height="32"
                      />
                    ) : (
                      <svg
                        aria-hidden="true"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="8" r="5" />
                        <path d="m8.5 12-2 9 5.5-2.5 5.5 2.5-2-9" />
                      </svg>
                    )}
                    <div>
                      <strong>{award.title}</strong>
                      <span>
                        {award.organization}
                        {award.year !== String(year) && ` / ${award.year}`}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className={styles.controls}>
        <button className={styles.play} type="button" onClick={togglePlayback}>
          <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
            <path
              fill="currentColor"
              d={playing ? "M4 3h3v10H4zm5 0h3v10H9z" : "M5 2.5v11L13 8z"}
            />
          </svg>
          {buttonLabel}
        </button>
        <ol className={styles.stops} aria-label="Career milestones">
          {chapters.map((item, index) => (
            <li key={item.year}>
              <button
                type="button"
                aria-label={`${item.year}: ${item.label}, ${item.title}`}
                aria-current={index === chapterIndex ? "step" : undefined}
                onClick={() => jumpTo(item.year)}
                style={{ "--stop": item.color } as React.CSSProperties}
              >
                <span className={styles.dot} aria-hidden="true" />
                <span>{item.year}</span>
                <span className={styles.stopLabel} aria-hidden="true">
                  {item.label}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.awardStops}>
        <Link to="/awards">Awards &amp; recognition</Link>
        <ol aria-label="Award years">
          {awardStops.map(([awardYear, entries]) => (
            <li key={awardYear}>
              <button
                type="button"
                aria-label={`${awardYear}: ${entries.map(({ title }) => title).join("; ")}`}
                aria-current={year === awardYear ? "true" : undefined}
                onClick={() => jumpTo(awardYear, true)}
              >
                {awardYear}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.caption}>
        <div>
          <p className={styles.milestone} style={{ color: chapter.color }}>
            {chapter.year} / {chapter.milestone} / {chapter.title}
          </p>
          <p className={styles.description}>{chapter.description}</p>
          <p className={styles.hardware}>
            Illustrative setup: {chapter.hardware.label}
          </p>
        </div>
        <div className={styles.evidence}>
          <p className={styles.evidenceLabel}>
            {year}
            {year === latestYear ? " YTD" : ""} / Public activity
          </p>
          <dl>
            <div>
              <dt>Stack Overflow answers</dt>
              <dd>{format(activity.answers)}</dd>
            </div>
            <div>
              <dt>GitHub contributions</dt>
              <dd>{format(activity.github)}</dd>
            </div>
          </dl>
          {onExploreYear ? (
            <Link
              to="#activity-title"
              onClick={() => {
                controller.current?.pause();
                setPlaying(false);
                onExploreYear(year);
              }}
            >
              Explore {year} in the charts{" "}
              <span aria-hidden="true">&#8595;</span>
            </Link>
          ) : (
            <Link to="/contributions">
              Explore the full Stack Overflow and GitHub charts{" "}
              <span aria-hidden="true">&#8594;</span>
            </Link>
          )}
        </div>
      </div>
      <p className={styles.announcement} aria-live={playing ? "off" : "polite"}>
        {year}: {chapter.milestone}, {chapter.title}
        {yearAwards?.map(({ title }) => `. ${title}`).join("")}
      </p>
    </div>
  );
}
