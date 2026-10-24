export interface Footnote {
  id: string;
  label: string;
  content: string;
  backReferenceId: string;
  backReferenceIds: string[];
}

const DEFINITION = /^\[\^([A-Za-z0-9_-]+)\]:\s*(.*)$/;
const REFERENCE = /^\[\^([A-Za-z0-9_-]+)\]/;

interface Fence {
  marker: "`" | "~";
  length: number;
}

function fenceRun(line: string): { fence: Fence; suffix: string } | null {
  const match = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
  if (!match) return null;
  return {
    fence: {
      marker: match[1][0] as Fence["marker"],
      length: match[1].length,
    },
    suffix: match[2],
  };
}

function isEscaped(value: string, index: number): boolean {
  let slashes = 0;
  for (let i = index - 1; i >= 0 && value[i] === "\\"; i -= 1) {
    slashes += 1;
  }
  return slashes % 2 === 1;
}

function replaceReferences(
  line: string,
  definitions: Map<string, string>,
  referenceIds: Map<string, string[]>,
): string {
  let output = "";
  let cursor = 0;

  while (cursor < line.length) {
    if (line[cursor] === "`") {
      let endOfRun = cursor + 1;
      while (line[endOfRun] === "`") endOfRun += 1;
      const delimiter = line.slice(cursor, endOfRun);
      const closing = line.indexOf(delimiter, endOfRun);
      if (closing !== -1) {
        output += line.slice(cursor, closing + delimiter.length);
        cursor = closing + delimiter.length;
        continue;
      }
    }

    if (line[cursor] === "[" && !isEscaped(line, cursor)) {
      const match = line.slice(cursor).match(REFERENCE);
      const label = match?.[1];
      if (match && label && definitions.has(label)) {
        const ids = referenceIds.get(label) ?? [];
        const referenceId = `fnref-${label}${ids.length ? `-${ids.length + 1}` : ""}`;
        ids.push(referenceId);
        referenceIds.set(label, ids);
        output += `<sup id="${referenceId}" class="footnote-reference"><a href="#fn-${label}" aria-label="Footnote ${label}">${label}</a></sup>`;
        cursor += match[0].length;
        continue;
      }
    }

    output += line[cursor];
    cursor += 1;
  }

  return output;
}

export function extractFootnotes(markdown: string): {
  body: string;
  notes: Footnote[];
} {
  const definitions = new Map<string, string>();
  const bodyLines: string[] = [];
  const lines = markdown.split(/\r?\n/);
  let fence: Fence | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const run = fenceRun(lines[i]);
    if (!fence && run) {
      fence = run.fence;
      bodyLines.push(lines[i]);
      continue;
    }
    if (fence) {
      if (
        run &&
        run.fence.marker === fence.marker &&
        run.fence.length >= fence.length &&
        !run.suffix.trim()
      ) {
        fence = null;
      }
      bodyLines.push(lines[i]);
      continue;
    }

    const definition = lines[i].match(DEFINITION);
    if (!definition) {
      bodyLines.push(lines[i]);
      continue;
    }

    const [, label, firstLine] = definition;
    const content = [firstLine];
    while (i + 1 < lines.length && /^(?: {4}|\t)/.test(lines[i + 1])) {
      i += 1;
      content.push(lines[i].replace(/^(?: {4}|\t)/, ""));
    }
    definitions.set(label, content.join("\n").trim());
  }

  const referenceIds = new Map<string, string[]>();
  fence = null;
  const body = bodyLines
    .map((line) => {
      const run = fenceRun(line);
      if (!fence && run) {
        fence = run.fence;
        return line;
      }
      if (fence) {
        if (
          run &&
          run.fence.marker === fence.marker &&
          run.fence.length >= fence.length &&
          !run.suffix.trim()
        ) {
          fence = null;
        }
        return line;
      }
      return replaceReferences(line, definitions, referenceIds);
    })
    .join("\n");

  const notes = [...definitions].flatMap(([label, content]) => {
    const ids = referenceIds.get(label);
    return ids
      ? [
          {
            id: `fn-${label}`,
            label,
            content,
            backReferenceId: ids[0],
            backReferenceIds: ids,
          },
        ]
      : [];
  });

  return { body, notes };
}
