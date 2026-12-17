import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { useHistory, useLocation } from "@docusaurus/router";
import { cosmosDbAgentKit, featuredProjects } from "../data/featured-projects";
import { profile } from "../data/profile";
import {
  parseTerminalCommand,
  readTerminalHash,
  terminalHash,
  terminalHelp,
  terminalPages,
  type PreviewCommand,
} from "../utils/terminal-commands";
import styles from "./PortfolioTerminal.module.scss";

const OPEN_EVENT = "portfolio-terminal:open";
const suggestions = ["help", "whoami", "ls projects", "ls social", "share"];
const pageNames = Object.keys(terminalPages).join(", ");
const host = new URL(profile.url).host.replace(/^www\./, "");

type Entry = { id: number; input?: string; content: ReactNode };

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

function CommandOutput({ command }: { command: PreviewCommand }): JSX.Element {
  switch (command) {
    case "help":
      return (
        <>
          <p>Available commands:</p>
          <dl className={styles.rows}>
            {Object.entries(terminalHelp).map(([name, description]) => (
              <React.Fragment key={name}>
                <dt>{name}</dt>
                <dd>{description}</dd>
              </React.Fragment>
            ))}
          </dl>
          <p className={styles.dim}>Pages: {pageNames}</p>
        </>
      );
    case "whoami":
      return (
        <>
          <p>
            {profile.name}, {profile.jobTitle} at {profile.employer.name}
          </p>
          <p className={styles.dim}>{profile.summary}</p>
        </>
      );
    case "ls projects":
      return (
        <dl className={styles.rows}>
          {[cosmosDbAgentKit, ...featuredProjects].map((project) => (
            <React.Fragment key={project.id}>
              <dt>
                <a href={project.url}>{project.title}</a>
              </dt>
              <dd>{project.description}</dd>
            </React.Fragment>
          ))}
        </dl>
      );
    case "ls social":
      return (
        <dl className={styles.rows}>
          {Object.entries(profile.profiles).map(([name, url]) => (
            <React.Fragment key={name}>
              <dt>{name}</dt>
              <dd>
                <a href={url}>{url.replace(/^https?:\/\/(www\.)?/, "")}</a>
              </dd>
            </React.Fragment>
          ))}
        </dl>
      );
  }
}

/** Navbar item (`type: "custom-terminal"`) that opens the global terminal. */
export function TerminalNavbarItem({
  mobile = false,
}: {
  mobile?: boolean;
}): JSX.Element | null {
  // The launcher stays in the top bar on small screens, so skip the sidebar copy.
  if (mobile) return null;
  return (
    <button
      type="button"
      className={`navbar__item navbar__link ${styles.launcher}`}
      aria-haspopup="dialog"
      aria-controls="portfolio-terminal"
      aria-keyshortcuts="`"
      aria-label="Terminal"
      title="Open terminal (`)"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
    >
      <span className={styles.launcherMark} aria-hidden="true">
        &gt;_
      </span>
      <span className={styles.launcherText}>Terminal</span>
    </button>
  );
}

export function PortfolioTerminal(): JSX.Element {
  const history = useHistory();
  const { hash } = useLocation();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const lastPreview = useRef<PreviewCommand>();
  const openedFromLink = useRef(false);
  const sequence = useRef(0);
  const [input, setInput] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);

  function showTerminal() {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    field.current?.focus();
  }

  function append(content: ReactNode, input?: string) {
    const id = sequence.current++;
    setEntries((previous) => [...previous, { id, input, content }]);
    return id;
  }

  useEffect(() => {
    const handleOpen = () => showTerminal();
    const handleKey = (event: KeyboardEvent) => {
      if (
        event.key !== "`" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isEditable(event.target) ||
        dialog.current?.open
      ) {
        return;
      }
      event.preventDefault();
      showTerminal();
    };
    window.addEventListener(OPEN_EVENT, handleOpen);
    document.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, handleOpen);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  useEffect(() => {
    const command = readTerminalHash(hash);
    if (!command) {
      if (openedFromLink.current) dialog.current?.close();
      openedFromLink.current = false;
      return;
    }

    openedFromLink.current = true;
    showTerminal();
    if (command === "invalid") {
      append(
        <p>This terminal link does not name a shareable command. Try help.</p>,
      );
    } else if (command !== "welcome") {
      lastPreview.current = command;
      append(<CommandOutput command={command} />, command);
    }
  }, [hash]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [entries]);

  function resetOutput() {
    lastPreview.current = undefined;
    setEntries([]);
  }

  function closeTerminal() {
    dialog.current?.close();
    const location = history.location;
    if (readTerminalHash(location.hash)) {
      history.replace({ ...location, hash: "" });
    }
  }

  async function shareTerminal(command: string) {
    const url = new URL(profile.url);
    url.hash = terminalHash(lastPreview.current);
    const link = <a href={url.href}>{url.href}</a>;
    const id = append(<p>{link}</p>, command);
    let message: string;
    try {
      await navigator.clipboard.writeText(url.href);
      message = "Link copied:";
    } catch {
      message = "Could not copy automatically. Copy this link:";
    }
    setEntries((previous) =>
      previous.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              content: (
                <p>
                  {message} {link}
                </p>
              ),
            }
          : entry,
      ),
    );
  }

  function run(value: string) {
    const command = parseTerminalCommand(value);
    setInput("");
    field.current?.focus();
    switch (command.kind) {
      case "empty":
        break;
      case "preview":
        lastPreview.current = command.command;
        append(<CommandOutput command={command.command} />, value.trim());
        break;
      case "unknown":
        append(
          <p>
            Command not found: {value.trim()}. Type help to see what&rsquo;s
            available.
          </p>,
          value.trim(),
        );
        break;
      case "invalid-page":
        append(
          <p>Usage: open &lt;page&gt;. Choose from {pageNames}.</p>,
          value.trim(),
        );
        break;
      case "clear":
        resetOutput();
        break;
      case "share":
        void shareTerminal(value.trim());
        break;
      case "exit":
        closeTerminal();
        break;
      case "open":
        closeTerminal();
        history.push(command.path);
        break;
    }
  }

  return (
    <dialog
      ref={dialog}
      id="portfolio-terminal"
      className={styles.panel}
      aria-labelledby="portfolio-terminal-title"
      onClose={() => {
        setInput("");
        resetOutput();
      }}
      onCancel={(event) => {
        event.preventDefault();
        closeTerminal();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          closeTerminal();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeTerminal();
      }}
    >
      <div className={styles.bar}>
        <span className={styles.bullet} aria-hidden="true">
          &gt;_
        </span>
        <h2 id="portfolio-terminal-title">{host} terminal</h2>
        <span className={styles.hint} aria-hidden="true">
          <kbd>`</kbd> open · <kbd>Esc</kbd> close
        </span>
        <button type="button" className={styles.close} onClick={closeTerminal}>
          Close
        </button>
      </div>
      <div className={styles.screen} onClick={() => field.current?.focus()}>
        <div
          ref={log}
          className={styles.output}
          role="log"
          aria-label="Terminal output"
          tabIndex={-1}
        >
          <p className={styles.dim}>
            Welcome to the {host} terminal. Type &lsquo;help&rsquo; to get
            started.
          </p>
          {entries.map((entry) => (
            <div className={styles.entry} key={entry.id}>
              {entry.input && (
                <p className={styles.echo}>
                  <span aria-hidden="true">$ </span>
                  {entry.input}
                </p>
              )}
              {entry.content}
            </div>
          ))}
        </div>
        <form
          className={styles.prompt}
          onSubmit={(event) => {
            event.preventDefault();
            run(input);
          }}
        >
          <label htmlFor="portfolio-terminal-command">
            <span className={styles.host}>{host}</span>{" "}
            <span className={styles.sigil}>$</span>
            <span className={styles.srOnly}>Terminal command</span>
          </label>
          <input
            ref={field}
            id="portfolio-terminal-command"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={160}
          />
        </form>
      </div>
      <div
        className={styles.chips}
        role="group"
        aria-label="Suggested commands"
      >
        {suggestions.map((command) => (
          <button type="button" key={command} onClick={() => run(command)}>
            {command}
          </button>
        ))}
      </div>
    </dialog>
  );
}
