import React from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import { DeveloperDesk } from "../components/homepage/DeveloperDesk";
import styles from "./office.module.scss";

export default function Office(): React.JSX.Element {
  return (
    <Layout
      title="My office"
      description="An animated, interactive illustration of Sajeetharan's desk. Every labeled object links to part of the site."
    >
      <main className={styles.page}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>A small, interactive detour</p>
          <h1>My office</h1>
          <p>
            Pair-programming with an AI agent, one mood at a time. Every labeled
            object on the desk links somewhere on the site.
          </p>
          <Link to="/">
            <span aria-hidden="true">&larr;</span> Back to the career walk
          </Link>
        </header>
        <div className={styles.desk}>
          <DeveloperDesk />
        </div>
      </main>
    </Layout>
  );
}
