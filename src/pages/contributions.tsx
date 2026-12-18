import React, { useState } from "react";
import Layout from "@theme/Layout";
import Heading from "@theme/Heading";
import Link from "@docusaurus/Link";
import ContributionCareerWalk from "../components/ContributionCareerWalk";
import history from "../data/contribution-history.json";
import { profile } from "../data/profile";
import styles from "./contributions.module.scss";

const { through, years } = history;
const latest = years[years.length - 1];
const first = years[0];
const launchYear = 2022;
const stackProfile = profile.profiles["Stack Overflow"];
const githubProfile = profile.profiles.GitHub;
const format = new Intl.NumberFormat("en-US");
const throughLabel = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(through));

const metrics = [
  {
    key: "answers",
    title: "My Stack Overflow answers",
    max: 2000,
    scale: "2k",
  },
  { key: "github", title: "My GitHub contributions", max: 2000, scale: "2k" },
  {
    key: "questions",
    title: "Stack Overflow questions, sitewide",
    max: 2500000,
    scale: "2.5m",
  },
] as const;

function displayCount(count: number | null) {
  return count === null ? "Not yet on platform" : format.format(count);
}

function ActivityChart({
  metric,
  selected,
}: {
  metric: (typeof metrics)[number];
  selected: (typeof years)[number];
}) {
  const x = (year: number) =>
    8 + (624 * (year - first.year)) / (latest.year - first.year);
  const y = (value: number) => 107 - (100 * value) / metric.max;
  const coord = (year: number, value: number) => `${x(year)},${y(value)}`;
  const complete = years.flatMap((row) => {
    const value = row[metric.key];
    return value !== null && row.year !== latest.year
      ? [coord(row.year, value)]
      : [];
  });
  const latestValue = latest[metric.key];
  const value = selected[metric.key];
  const launch = (x(launchYear) + x(launchYear + 1)) / 2;

  return (
    <article className={`${styles.chart} ${styles[metric.key]}`}>
      <div className={styles.chartHeader}>
        <h3>{metric.title}</h3>
        <div className={styles.chartValue}>
          <strong>{displayCount(value)}</strong>
          <span>
            {selected.year}
            {selected.year === latest.year ? " YTD" : ""}
          </span>
        </div>
      </div>
      <div className={styles.plot}>
        <div className={styles.axis} aria-hidden="true">
          <span>{metric.scale}</span>
          <span>0</span>
        </div>
        <svg
          viewBox="0 0 640 114"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect
            className={styles.aiEra}
            x={launch}
            y="7"
            width={632 - launch}
            height="100"
          />
          {[7, 57, 107].map((tick) => (
            <line
              key={tick}
              className={styles.grid}
              x1="8"
              x2="632"
              y1={tick}
              y2={tick}
            />
          ))}
          <line
            className={styles.launch}
            x1={launch}
            x2={launch}
            y1="7"
            y2="107"
          />
          <line
            className={styles.cursor}
            x1={x(selected.year)}
            x2={x(selected.year)}
            y1="7"
            y2="107"
          />
          <polyline className={styles.series} points={complete.join(" ")} />
          {latestValue !== null && (
            <polyline
              className={`${styles.series} ${styles.partial}`}
              points={`${complete[complete.length - 1]} ${coord(latest.year, latestValue)}`}
            />
          )}
          {value !== null && (
            <line
              className={styles.point}
              x1={x(selected.year)}
              x2={x(selected.year)}
              y1={y(value)}
              y2={y(value) + 0.01}
            />
          )}
        </svg>
      </div>
      <div className={styles.years} aria-hidden="true">
        {[first.year, 2014, 2018, 2022, latest.year].map((year) => (
          <span key={year}>{year}</span>
        ))}
      </div>
    </article>
  );
}

export default function Contributions(): React.JSX.Element {
  const [year, setYear] = useState(latest.year);
  const selected = years[year - first.year];

  return (
    <Layout
      title="From answering to building"
      description="How I went from software engineering and answering questions on Stack Overflow to leading developer experience at Microsoft and building with AI."
    >
      <main className={styles.page}>
        <div className={styles.shell}>
          <header className={styles.hero}>
            <div>
              <p className={styles.kicker}>
                The contribution shift <span>2010&ndash;2026</span>
              </p>
              <h1>
                From answering
                <br />
                to <em>building.</em>
              </h1>
            </div>
            <div className={styles.intro}>
              <p>
                Answering questions on Stack Overflow taught me where developers
                get stuck. Today I use that perspective to lead developer
                experience for Azure Cosmos DB at Microsoft and build tools in
                the open.
              </p>
              <div className={styles.links}>
                <Link className={styles.roleLink} to="/contact#recruiters">
                  Discuss a role
                </Link>
                <Link to="/projects">Explore my projects</Link>
              </div>
            </div>
          </header>

          <section className={styles.story} aria-labelledby="career-story">
            <div className={styles.timelineHeader}>
              <div>
                <p className={styles.kicker}>01 / Career story</p>
                <Heading as="h2" id="career-story" tabIndex={-1}>
                  The career behind the numbers
                </Heading>
              </div>
              <div className={styles.links}>
                <Link to="/career#experience-title">Full career history</Link>
              </div>
            </div>
            <ContributionCareerWalk onExploreYear={setYear} />
            <p className={styles.note}>
              Pillars and readouts show public activity by calendar year, not
              employer output.
            </p>
          </section>

          <section className={styles.timeline} aria-labelledby="activity-title">
            <div className={styles.timelineHeader}>
              <div>
                <p className={styles.kicker}>02 / The record</p>
                <Heading as="h2" id="activity-title" tabIndex={-1}>
                  One timeline, three signals
                </Heading>
              </div>
              <label className={styles.picker}>
                Explore a year
                <select
                  value={year}
                  onChange={(event) =>
                    setYear(Number(event.currentTarget.value))
                  }
                >
                  {years.map((row) => (
                    <option key={row.year} value={row.year}>
                      {row.year}
                      {row.year === latest.year ? " YTD" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className={styles.legend}>
              <span>
                <i className={styles.launchKey} aria-hidden="true" /> ChatGPT
                launched Nov. 30, 2022
              </span>
              <span>
                <i className={styles.partialKey} aria-hidden="true" /> 2026
                through {throughLabel}
              </span>
            </div>
            <div className={styles.charts}>
              {metrics.map((metric) => (
                <ActivityChart
                  key={metric.key}
                  metric={metric}
                  selected={selected}
                />
              ))}
            </div>
            <p className={styles.note}>
              Each chart has its own scale. Blank years precede my account; zero
              means there was no recorded activity.
            </p>
          </section>

          <section className={styles.readout} aria-labelledby="readout-title">
            <p className={styles.kicker}>03 / What changed</p>
            <h2 id="readout-title">The decline started before AI</h2>
            <div className={styles.readoutGrid}>
              <div>
                <h3>I was already answering less</h3>
                <p>
                  I went from 1,874 answers in 2017 to 199 in 2021. AI changed
                  where I went for help and what I did with the time I used to
                  spend answering.
                </p>
              </div>
              <div>
                <h3>New questions fell 95%</h3>
                <p>
                  Stack Overflow went from about 2.18 million visible questions
                  posted in 2016 to 109,000 in 2025. This is a drop in new
                  questions, not a measure of traffic or proof AI caused it.
                </p>
              </div>
              <div>
                <h3>I could build more</h3>
                <p>
                  With AI helping me prototype and iterate, I could try more
                  ideas. My public GitHub calendar went from 346 contributions
                  in 2022 to 799 in 2025. Those are activity counts, not
                  projects shipped.
                </p>
              </div>
            </div>
          </section>

          <section className={styles.sources} aria-labelledby="sources-title">
            <p className={styles.kicker}>04 / The audit trail</p>
            <h2 id="sources-title">Data &amp; sources</h2>
            <div className={styles.links}>
              <a href={stackProfile}>Stack Overflow profile</a>
              <a href={githubProfile}>GitHub profile</a>
            </div>
            <p>
              This snapshot uses UTC calendar years. The Stack Exchange API
              counts currently visible{" "}
              <a href="https://api.stackexchange.com/docs/answers-on-users">
                answers by my account
              </a>{" "}
              and{" "}
              <a href="https://api.stackexchange.com/docs/questions">
                questions across Stack Overflow
              </a>{" "}
              by creation date. GitHub counts come from my signed-out{" "}
              <a
                href={`${githubProfile}?tab=overview&from=${latest.year}-01-01&to=${through}`}
              >
                profile calendar
              </a>{" "}
              under{" "}
              <a href="https://docs.github.com/en/account-and-profile/reference/profile-contributions-reference">
                GitHub&apos;s counting rules
              </a>
              . The{" "}
              <a href="https://openai.com/index/chatgpt/">ChatGPT launch</a> is
              a reference point, not a causal estimate.
            </p>
            <details>
              <summary>View the full annual data</summary>
              <table>
                <caption>
                  Annual activity &middot; 2026 through {throughLabel}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">My answers</th>
                    <th scope="col">My GitHub</th>
                    <th scope="col">Sitewide questions</th>
                  </tr>
                </thead>
                <tbody>
                  {years.map((row) => (
                    <tr key={row.year}>
                      <th scope="row">
                        {row.year}
                        {row.year === latest.year ? " YTD" : ""}
                      </th>
                      {metrics.map(({ key }) => (
                        <td key={key}>{displayCount(row[key])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </section>
        </div>
      </main>
    </Layout>
  );
}
