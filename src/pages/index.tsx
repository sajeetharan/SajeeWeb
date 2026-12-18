import React from "react";
import Link from "@docusaurus/Link";
import useBaseUrl from "@docusaurus/useBaseUrl";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import Layout from "@theme/Layout";
import Heading from "@theme/Heading";
import Head from "@docusaurus/Head";
import Image from "@theme/IdealImage";
import { personSchema, profile } from "../data/profile";
import ContributionCareerWalk from "../components/ContributionCareerWalk";
import { cosmosDbAgentKit, featuredProjects } from "../data/featured-projects";
import NavbarSocialLinks from "../components/NavbarSocialLinks";
import styles from "./index.module.scss";

const selectedProjects = [
  {
    ...featuredProjects[1],
    note: "Public reads, private mutations, and ingestion take separate paths instead of sharing one catch-all endpoint.",
    stack: "Next.js / Three.js / Azure Cosmos DB",
    flow: [],
  },
  {
    ...featuredProjects[0],
    note: "Local and Azure paths share application contracts. A mock model keeps tests deterministic; the emulator is not a production performance benchmark.",
    stack: "TypeScript / React / Azure Cosmos DB",
    flow: ["React interface", "Agent API", "Scoped memory"],
  },
  {
    ...featuredProjects[2],
    note: "Authentication stays at the server boundary with Microsoft Entra ID. Clients call MCP tools instead of holding database credentials.",
    stack: ".NET / MCP / Azure Container Apps",
    flow: ["Coding assistant", "MCP tools", "Azure Cosmos DB"],
  },
];

const selectedWriting = [
  {
    title: "Teaching AI Coding Agents to Build It Right the First Time",
    url: "/blogs/teaching-ai-coding-agents-to-build-it-right-the-first-time",
    date: "2026-12-01",
    label: "01 Dec 2026",
    topic: "Field notes",
    description: "Better context, reusable skills, and checking what we ship.",
  },
  {
    title: "Why Product Managers Who Build Have an Edge in the AI Era",
    url: "/blogs/why-product-managers-matter-in-the-ai-era",
    date: "2026-11-15",
    label: "15 Nov 2026",
    topic: "Product",
    description:
      "Where a working prototype helps, and where product judgment still matters.",
  },
  {
    title: "Build an AI Agent with Azure Cosmos DB: End-to-End Guide",
    url: "/blogs/build-an-ai-agent-with-azure-cosmos-db",
    date: "2026-10-03",
    label: "03 Oct 2026",
    topic: "Engineering",
    description:
      "Local setup, durable memory, tenant isolation, and diagnostics.",
  },
];

export default function Home(): JSX.Element {
  const { siteConfig } = useDocusaurusContext();
  const agentKitArtwork = useBaseUrl("/img/cosmosdb-agent-kit.jpg");

  return (
    <Layout description={siteConfig.tagline} noFooter>
      <Head>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            ...personSchema,
          }).replace(/</g, "\\u003c")}
        </script>
      </Head>
      <main className={styles.home}>
        <header id="about" tabIndex={-1} className={styles.intro}>
          <div className={styles.introCopy}>
            <p className={styles.eyebrow}>
              Developer tools, from both sides of the build.
            </p>
            <h1>Hi, I&apos;m Sajee.</h1>
            <p className={styles.role}>
              {profile.jobTitle} at {profile.employer.name}.
            </p>
            <p className={styles.introDescription}>
              I work on developer experience and agent-native products. I build
              AI agents, create reusable skills and MCP integrations, and bring
              AI into developer workflows.
            </p>
            <nav className={styles.primaryActions} aria-label="Browse my work">
              <Link className={styles.projectCta} to="#featured-projects">
                View projects <span aria-hidden="true">&rarr;</span>
              </Link>
              <Link className={styles.secondaryCta} to="/blogs">
                Read articles <span aria-hidden="true">&rarr;</span>
              </Link>
            </nav>
            <div className={styles.socials}>
              <NavbarSocialLinks inline />
            </div>
          </div>
          <div
            className={styles.shippedWork}
            data-intro-project={cosmosDbAgentKit.id}
          >
            <img
              className={styles.shippedArtwork}
              src={agentKitArtwork}
              alt=""
              width="1024"
              height="1024"
              loading="lazy"
            />
            <p className={styles.eyebrow}>One thing I shipped</p>
            <Link
              to={cosmosDbAgentKit.url}
              className={styles.textLink}
              data-portfolio-project={cosmosDbAgentKit.id}
              data-portfolio-action="source"
            >
              {cosmosDbAgentKit.title} <span aria-hidden="true">&rarr;</span>
            </Link>
            <p>{cosmosDbAgentKit.description}</p>
          </div>
        </header>

        <section
          className={styles.careerWalk}
          aria-labelledby="career-walk-title"
          data-career-walk
        >
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>2011 to 2026 / Career in motion</p>
              <h2 id="career-walk-title">
                Fifteen years, one walk: from answering to building.
              </h2>
              <p className={styles.sectionDescription}>
                Watch me walk past each company I joined while my Stack Overflow
                answers fade and my GitHub contributions pick up as I build with
                AI.
              </p>
            </div>
            <Link className={styles.textLink} to="/contributions">
              See the data <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
          <ContributionCareerWalk />
        </section>

        <section className={styles.section} aria-labelledby="featured-projects">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>01 / Selected work</p>
              <Heading as="h2" id="featured-projects" tabIndex={-1}>
                Selected projects
              </Heading>
              <p className={styles.sectionDescription}>
                Source code, architecture choices, and what shipped.
              </p>
            </div>
            <Link className={styles.textLink} to="/projects">
              All projects <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
          <div className={styles.projectGrid}>
            {selectedProjects.map((project, index) => (
              <article
                key={project.id}
                className={styles.projectCard}
                data-portfolio-project={project.id}
              >
                <figure className={styles.projectPreview}>
                  {project.id === "devglobe" ? (
                    <Image
                      img={require("./assets/projects/devglobe.png")}
                      alt="DevGlobe interface with a searchable developer globe and contributor list."
                      width="1898"
                      height="926"
                      loading="lazy"
                    />
                  ) : (
                    <div className={styles.flow}>
                      <span className={styles.eyebrow}>How it connects</span>
                      <ol>
                        {project.flow.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                  <figcaption>
                    {project.id === "devglobe"
                      ? "From the project: developer discovery on a globe."
                      : "Architecture sketch / " + project.title}
                  </figcaption>
                </figure>
                <div className={styles.projectCopy}>
                  <p className={styles.projectMeta}>
                    <span>0{index + 1}</span> {project.role} / Open source
                  </p>
                  <Heading as="h3" id={`project-${project.id}`} tabIndex={-1}>
                    {project.title}
                  </Heading>
                  <p className={styles.problem}>{project.problem}</p>
                  <dl className={styles.projectFacts}>
                    <div>
                      <dt>My contribution</dt>
                      <dd>{project.contribution}</dd>
                    </div>
                    <div>
                      <dt>What shipped</dt>
                      <dd>{project.outcome}</dd>
                    </div>
                  </dl>
                  <div className={styles.engineeringNote}>
                    <h4>A design decision</h4>
                    <p>{project.note}</p>
                  </div>
                  <p className={styles.stack}>{project.stack}</p>
                  <div className={styles.projectActions}>
                    <a
                      href={project.url}
                      className={styles.textLink}
                      data-portfolio-project={project.id}
                      data-portfolio-action="source"
                      aria-label={`View source for ${project.title}`}
                    >
                      View source <span aria-hidden="true">&rarr;</span>
                    </a>
                    {"demo" in project && project.demo && (
                      <a
                        href={project.demo}
                        className={styles.textLink}
                        data-portfolio-project={project.id}
                        data-portfolio-action="demo"
                        aria-label={`Try ${project.title}`}
                      >
                        Try it <span aria-hidden="true">&rarr;</span>
                      </a>
                    )}
                    {"guide" in project && project.guide && (
                      <Link
                        to={project.guide}
                        className={styles.textLink}
                        data-portfolio-project={project.id}
                        data-portfolio-action="guide"
                        aria-label={`Read the build notes for ${project.title}`}
                      >
                        Build notes <span aria-hidden="true">&rarr;</span>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="writing-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>02 / Notes from the work</p>
              <h2 id="writing-title">Writing &amp; talks</h2>
            </div>
            <Link className={styles.textLink} to="/blogs">
              All articles <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
          <div className={styles.writingList}>
            {selectedWriting.map((article) => (
              <article key={article.url} data-selected-writing>
                <div className={styles.articleMeta}>
                  <time dateTime={article.date}>{article.label}</time>
                  <span>{article.topic}</span>
                </div>
                <div>
                  <h3>
                    <Link to={article.url}>{article.title}</Link>
                  </h3>
                  <p>{article.description}</p>
                </div>
                <span className={styles.articleArrow} aria-hidden="true">
                  &rarr;
                </span>
              </article>
            ))}
          </div>
          <div className={styles.talk}>
            <figure className={styles.talkPhoto}>
              <img
                src="/img/blog/wearedevelopers-india-2026-on-stage.jpg"
                alt="Sajee presenting a talk about coding agents at WeAreDevelopers India."
                width="731"
                height="975"
                loading="lazy"
              />
              <figcaption>Bengaluru, Nov 2026</figcaption>
            </figure>
            <div className={styles.talkCopy}>
              <p className={styles.eyebrow}>
                On stage / <time dateTime="2026-11-26">26 Nov 2026</time>
              </p>
              <h3>
                <a href="https://www.wearedevelopers.com/videos/100652-teaching-ai-coding-agents-to-build-it-right-the-first-time">
                  Teaching AI Coding Agents to Build It Right the First Time
                  <span aria-hidden="true"> &rarr;</span>
                </a>
              </h3>
              <p>WeAreDevelopers India, Bengaluru. Watch the recording.</p>
              <Link id="talks" to="/talks">
                All talks <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="background-title">
          <p className={styles.eyebrow}>03 / A little background</p>
          <div className={styles.background}>
            <h2 id="background-title">
              An engineer who moved into product.
              <br />
              Never stopped building.
            </h2>
            <div>
              <p>
                I started in software engineering in 2011. Today I work on Azure
                Cosmos DB developer experience at Microsoft, bringing that
                engineering background to product decisions.
              </p>
              <p>
                Outside that work, I build open-source projects and share what I
                learn through writing, talks, and conversations.
              </p>
              <Link className={styles.textLink} to="/career">
                Professional background <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </section>

        <section
          id="mentoring"
          tabIndex={-1}
          className={`${styles.section} ${styles.mentoring}`}
          aria-labelledby="mentoring-title"
        >
          <h2 id="mentoring-title">Happy to help</h2>
          <p>
            Engineering to product management, or PM interviews? Start with a
            free checklist, or bring a question.
          </p>
          <div className={styles.links}>
            <Link
              to="/engineer-to-pm-checklist"
              data-mentoring-source="homepage"
              data-mentoring-action="checklist"
            >
              Use the free PM checklist <span aria-hidden="true">&rarr;</span>
            </Link>
            <Link
              to="/mentored"
              data-mentoring-source="homepage"
              data-mentoring-action="explore"
            >
              Talk through a question <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </section>

        <section
          id="connect"
          tabIndex={-1}
          className={styles.section}
          aria-labelledby="connect-title"
        >
          <p className={styles.eyebrow}>
            Have a question or something to build?
          </p>
          <h2 id="connect-title" className={styles.contactTitle}>
            Let&apos;s compare notes.
          </h2>
          <div className={styles.links}>
            <Link to="/contact">Get in touch</Link>
            <a href={profile.profiles.GitHub}>GitHub</a>
            <a href={profile.profiles.LinkedIn}>LinkedIn</a>
            <a href={profile.profiles["X / Twitter"]}>X / Twitter</a>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <span>{profile.name}</span>
        <div className={styles.links}>
          <Link to="/career">About</Link>
          <Link id="work" to="/projects">
            Work
          </Link>
          <Link to="/contact">Contact</Link>
          <Link to="/topics">Topics</Link>
          <Link to="/privacy">Privacy</Link>
        </div>
      </footer>
    </Layout>
  );
}
