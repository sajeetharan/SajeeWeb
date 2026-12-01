import React from "react";
import styles from "./UpcomingEvents.module.scss";

export function UpcomingEvents(): JSX.Element {
  return (
    <aside className={styles.upcoming} aria-label="Upcoming events">
      <div>
        <h2>Upcoming Events</h2>
        <h3>DevFest Sri Lanka 2026</h3>
        <p>
          <time dateTime="2027-01-03">3 January 2027</time>
          {" / "}Colombo, Sri Lanka
        </p>
      </div>
      <a
        href="https://devfest.lk/tickets"
        target="_blank"
        rel="noopener noreferrer"
        className={styles.agenda}
      >
        Get tickets &rarr;
        <span className={styles.visuallyHidden}> (opens in a new tab)</span>
      </a>
    </aside>
  );
}
