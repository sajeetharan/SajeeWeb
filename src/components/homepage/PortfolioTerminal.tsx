import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { useHistory, useLocation } from "@docusaurus/router";
import {
  cosmosDbAgentKit,
  featuredProjects,
} from "../../data/featured-projects";
import { profile } from "../../data/profile";
import {
  parseTerminalCommand,
  readTerminalHash,
  terminalHash,
  terminalHelp,
  terminalPages,
  type PreviewCommand,
} from "../../utils/terminal-commands";
import styles from "./PortfolioTerminal.module.scss";

const suggestions = ["help", "whoami", "ls projects", "ls social", "share"];
const pageNames = Object.keys(terminalPages).join(", ");

type Entry = { id: number; input?: string; content: ReactNode };

function CommandOutput({ command }: { command: PreviewCommand }): JSX.Element {
  switch (command) {
    case "help":
      return (
        <>
          <dl className={styles.help}>
            {Object.entries(terminalHelp).map(([name, description]) => (
              <React.Fragment key={name}>
                <dt>{name}</dt>
                <dd>{description}</dd>
              </React.Fragment>
            ))}
          </dl>
          <p>Pages: {pageNames}.</p>
        </>
      );
    case "whoami":
      return (
        <>
          <p>
            {profile.name} / {profile.jobTitle} at {profile.employer.name}
          </p>
          <p>{profile.summary}</p>
        </>
      );
    case "ls projects":
      return (
        <ul className={styles.results}>
          {[cosmosDbAgentKit, ...featuredProjects].map((project) => (
            <li key={project.id}>
              <a href={project.url}>{project.title}</a>
              <p>{project.description}</p>
            </li>
          ))}
        </ul>
      );
    case "ls social":
      return (
        <ul className={styles.results}>
          {Object.entries(profile.profiles).map(([name, url]) => (
            <li key={name}>
              <a href={url}>{name}</a>
            </li>
          ))}
        </ul>
      );
  }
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
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);

  function showTerminal() {
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
      setIsOpen(true);
    }
    field.current?.focus();
  }

  function append(content: ReactNode, input?: string) {
    const id = sequence.current++;
    setEntries((previous) => [...previous, { id, input, content }]);
    return id;
  }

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
    switch (command.kind) {
      case "empty":
        break;
      case "preview":
        lastPreview.current = command.command;
        append(<CommandOutput command={command.command} />, value.trim());
        break;
      case "unknown":
        append(
          <p>Command not found. Type help to see what&rsquo;s available.</p>,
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
    <>
      <button
        type="button"
        className={styles.launcher}
        aria-haspopup="dialog"
        aria-controls="portfolio-terminal"
        aria-expanded={isOpen}
        onClick={showTerminal}
      >
        <span aria-hidden="true">&gt;_</span> Terminal
      </button>
      <dialog
        ref={dialog}
        id="portfolio-terminal"
        className={styles.panel}
        aria-labelledby="portfolio-terminal-title"
        onClose={() => {
          setIsOpen(false);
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
        <header className={styles.header}>
          <span className={styles.mark} aria-hidden="true">
            &gt;_
          </span>
          <div>
            <h2 id="portfolio-terminal-title">Sajee&rsquo;s terminal</h2>
            <p>Portfolio console / Read only</p>
          </div>
          <button
            type="button"
            className={styles.control}
            onClick={closeTerminal}
          >
            Close
          </button>
        </header>
        <div
          ref={log}
          className={styles.log}
          role="log"
          aria-label="Terminal output"
          tabIndex={0}
        >
          <p className={styles.welcome}>
            Explore my work from the command line. Try <strong>help</strong> to
            get started.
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
        <div className={styles.prompt}>
          <label htmlFor="portfolio-terminal-command" aria-hidden="true">
            sajee:~$
          </label>
          <input
            ref={field}
            id="portfolio-terminal-command"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                run(input);
              }
            }}
            aria-label="Terminal command"
            placeholder="Type a command"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={160}
          />
          <button
            type="button"
            className={`${styles.control} ${styles.run}`}
            onClick={() => run(input)}
          >
            Run
          </button>
        </div>
        <div
          className={styles.suggestions}
          role="group"
          aria-label="Suggested commands"
        >
          {suggestions.map((command) => (
            <button
              type="button"
              className={styles.control}
              key={command}
              onClick={() => run(command)}
            >
              {command}
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
