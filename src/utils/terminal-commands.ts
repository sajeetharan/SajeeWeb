const previews = {
  help: "List available commands",
  whoami: "Get to know Sajee",
  "ls projects": "List featured projects",
  "ls social": "Find Sajee around the web",
};

export type PreviewCommand = keyof typeof previews;

export const terminalHelp = {
  ...previews,
  "open <page>": "Go to a page on this site",
  share: "Copy a link to this terminal",
  clear: "Reset the output",
  exit: "Close the terminal",
};

export const terminalPages = {
  home: "/",
  about: "/career",
  projects: "/projects",
  blog: "/blogs",
  talks: "/talks",
  mentoring: "/mentored",
  developers: "/developers",
  contact: "/contact",
};

function isKey<T extends object>(
  object: T,
  key: string,
): key is keyof T & string {
  return Object.prototype.hasOwnProperty.call(object, key);
}

export function parseTerminalCommand(input: string) {
  const command = input.trim().toLowerCase().replace(/\s+/g, " ");
  if (!command) return { kind: "empty" } as const;
  if (isKey(previews, command)) return { kind: "preview", command } as const;
  if (command === "share" || command === "clear" || command === "exit") {
    return { kind: command } as const;
  }
  if (command === "open" || command.startsWith("open ")) {
    const page = command.slice(5);
    if (isKey(terminalPages, page)) {
      return { kind: "open", path: terminalPages[page] } as const;
    }
    return { kind: "invalid-page" } as const;
  }
  return { kind: "unknown" } as const;
}

export function terminalHash(command?: PreviewCommand): string {
  return command ? `#terminal/${encodeURIComponent(command)}` : "#terminal";
}

export function readTerminalHash(
  hash: string,
): PreviewCommand | "welcome" | "invalid" | null {
  if (hash === "#terminal") return "welcome";
  if (!hash.startsWith("#terminal/")) return null;

  return (
    Object.keys(previews).find(
      (command): command is PreviewCommand =>
        isKey(previews, command) && terminalHash(command) === hash,
    ) ?? "invalid"
  );
}
