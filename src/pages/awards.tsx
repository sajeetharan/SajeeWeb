import React, { useRef, useState } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import credly from "../data/credly-badges.json";
import { awards, type Award, type Category } from "../data/awards";
import styles from "./awards.module.scss";

type Filter = "featured" | "all" | Category;

const categoryLabels: Record<Category, string> = {
  award: "Award",
  recognition: "Recognition",
  certification: "Certification",
  speaking: "Speaking & coaching",
  learning: "Learning",
};

const filters: { value: Filter; label: string }[] = [
  { value: "featured", label: "Highlights" },
  { value: "all", label: "All" },
  { value: "award", label: "Awards" },
  { value: "recognition", label: "Recognition" },
  { value: "certification", label: "Certifications" },
  { value: "speaking", label: "Speaking & coaching" },
  { value: "learning", label: "Learning" },
];

function matchesFilter(award: Award, filter: Filter): boolean {
  return (
    filter === "all" ||
    (filter === "featured"
      ? Boolean(award.featured)
      : award.category === filter)
  );
}

export default function Awards(): JSX.Element {
  const [filter, setFilter] = useState<Filter>("featured");
  const [selectedAward, setSelectedAward] = useState<Award | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const visibleAwards = awards.filter((award) => matchesFilter(award, filter));

  return (
    <Layout
      title="Awards & Recognition"
      description="Selected career highlights, community recognition, and verified Credly badges."
    >
      <main className={styles.awardsPage}>
        <div className="container">
          <header className={styles.header}>
            <p className={styles.eyebrow}>EXPERTISE / COMMUNITY / IMPACT</p>
            <h1>Awards &amp; Recognition</h1>
            <p className={styles.subtitle}>
              A few career highlights first. Explore the full collection of
              awards, community recognition, and verified learning credentials.
            </p>
            <a className={styles.profileLink} href={credly.profile}>
              View my badge wallet on Credly &rarr;
            </a>
          </header>

          <div
            className={styles.filters}
            role="group"
            aria-label="Filter awards and recognition"
          >
            {filters.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                aria-controls="awards-results"
                onClick={() => setFilter(value)}
              >
                {label}
                <span className={styles.count}>
                  {awards.filter((award) => matchesFilter(award, value)).length}
                </span>
              </button>
            ))}
          </div>

          <div className={styles.resultsHeader}>
            <h2>{filters.find(({ value }) => value === filter)?.label}</h2>
            <p role="status" aria-live="polite" aria-atomic="true">
              Showing {visibleAwards.length} of {awards.length} recognitions
            </p>
          </div>
          <div
            id="awards-results"
            className={`${styles.awardsGrid} ${filter === "featured" ? styles.highlightGrid : ""}`}
          >
            {visibleAwards.map((award) => (
              <article key={award.id} className={styles.awardCard}>
                <button
                  type="button"
                  className={styles.imageButton}
                  aria-label={`View image: ${award.title}`}
                  aria-haspopup="dialog"
                  onClick={() => {
                    setSelectedAward(award);
                    dialog.current?.showModal();
                  }}
                >
                  <img
                    src={award.image}
                    alt=""
                    className={styles.awardImage}
                    width="360"
                    height="240"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className={styles.viewHint}>View image</span>
                </button>
                <div className={styles.cardContent}>
                  <span className={styles.categoryBadge}>
                    {categoryLabels[award.category]}
                  </span>
                  <h3 className={styles.awardTitle}>{award.title}</h3>
                  <div className={styles.awardMeta}>
                    <span>{award.organization}</span>
                    {award.issuedAt ? (
                      <span>
                        Issued{" "}
                        <time dateTime={award.issuedAt}>{award.issuedAt}</time>
                      </span>
                    ) : (
                      <span>{award.year}</span>
                    )}
                  </div>
                  {award.expiresAt && (
                    <p className={styles.expiry}>
                      {award.expiresAt <= credly.verifiedAt
                        ? "Expired "
                        : "Expires "}
                      <time dateTime={award.expiresAt}>{award.expiresAt}</time>{" "}
                      (historical credential)
                    </p>
                  )}
                  <p className={styles.description}>{award.description}</p>
                  {award.id === "skillgraph-2026" && (
                    <p className={styles.description}>
                      Building your next career move in AI or product
                      management?{" "}
                      <Link
                        to="/mentored"
                        className={styles.awardLink}
                        data-mentoring-source="awards"
                        data-mentoring-action="explore"
                      >
                        Explore 1:1 mentoring &rarr;
                      </Link>
                    </p>
                  )}
                  {award.link && (
                    <a href={award.link} className={styles.awardLink}>
                      {award.issuedAt ? "Verify on Credly" : "View details"}{" "}
                      &rarr;
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
          <p className={styles.notice}>
            {credly.badges.length} public Credly badges verified on{" "}
            <time dateTime={credly.verifiedAt}>{credly.verifiedAt}</time>.
            Credentials are a historical record, not a claim of current
            certification. Follow the source link for current status.
          </p>
        </div>

        <dialog
          ref={dialog}
          className={styles.modal}
          aria-labelledby="award-image-title"
          onClose={() => setSelectedAward(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) dialog.current?.close();
          }}
        >
          <div className={styles.modalContent}>
            <button
              type="button"
              className={styles.closeButton}
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              Close image
            </button>
            <h2 id="award-image-title">{selectedAward?.title}</h2>
            {selectedAward && (
              <img
                src={selectedAward.fullImage ?? selectedAward.image}
                alt={selectedAward.title}
                className={styles.modalImage}
              />
            )}
          </div>
        </dialog>
      </main>
    </Layout>
  );
}
