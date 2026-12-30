import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";

type Block =
  | { type: "h"; level: 1 | 2 | 3; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

const INLINE =
  /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;

function parseLegalMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({
        type: "h",
        level: heading[1].length as 1 | 2 | 3,
        text: heading[2],
      });
      i += 1;
      continue;
    }

    if (line.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        tableLines.push(lines[i]);
        i += 1;
      }
      const table = parseTable(tableLines);
      if (table) blocks.push(table);
      continue;
    }

    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith("- ")) {
        items.push(lines[i].slice(2));
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    const para = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("#") &&
      !lines[i].startsWith("|") &&
      !lines[i].startsWith("- ")
    ) {
      para.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "p", text: para.join(" ") });
  }

  return blocks;
}

function parseTable(lines: string[]): Block | null {
  const rows = lines
    .map(splitRow)
    .filter((cells) => !cells.every((cell) => /^:?-{3,}:?$/.test(cell)));
  if (rows.length === 0) return null;
  const [headers, ...body] = rows;
  return { type: "table", headers, rows: body };
}

function splitRow(line: string): string[] {
  return line
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function Inline({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    nodes.push(<InlineToken key={index} token={match[0]} />);
    last = index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}

function InlineToken({ token }: { token: string }) {
  if (token.startsWith("`")) {
    return (
      <code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[0.9em]">
        {token.slice(1, -1)}
      </code>
    );
  }
  if (token.startsWith("**")) {
    return (
      <strong className="font-semibold text-[#0F172A]">
        <Inline text={token.slice(2, -2)} />
      </strong>
    );
  }
  const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
  if (!link) return token;
  return <LegalLink href={link[2]}>{link[1]}</LegalLink>;
}

function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  const className =
    "text-[#2563EB] underline decoration-[#2563EB]/30 underline-offset-2 hover:decoration-[#2563EB]";
  if (href.startsWith("/")) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    );
  }
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      className={className}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {children}
    </a>
  );
}

export function LegalDocument({ markdown }: { markdown: string }) {
  const blocks = parseLegalMarkdown(markdown);
  return (
    <article className="text-sm leading-relaxed text-[#334155]">
      {blocks.map((block, index) => (
        <Fragment key={index}>
          {block.type === "h" && block.level === 1 && (
            <h1 className="text-3xl font-bold tracking-tight text-[#0F172A]">
              <Inline text={block.text} />
            </h1>
          )}
          {block.type === "h" && block.level === 2 && (
            <h2 className="mt-10 text-xl font-semibold tracking-tight text-[#0F172A]">
              <Inline text={block.text} />
            </h2>
          )}
          {block.type === "h" && block.level === 3 && (
            <h3 className="mt-6 text-base font-semibold text-[#0F172A]">
              <Inline text={block.text} />
            </h3>
          )}
          {block.type === "p" && (
            <p className="mt-4">
              <Inline text={block.text} />
            </p>
          )}
          {block.type === "ul" && (
            <ul className="mt-4 list-disc space-y-2 pl-5">
              {block.items.map((item) => (
                <li key={item}>
                  <Inline text={item} />
                </li>
              ))}
            </ul>
          )}
          {block.type === "table" && (
            <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                <thead className="bg-[#F8FAFC] text-[#0F172A]">
                  <tr>
                    {block.headers.map((header) => (
                      <th key={header} className="px-3 py-2 font-semibold">
                        <Inline text={header} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row) => (
                    <tr key={row.join("|")} className="border-t border-[#E2E8F0]">
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className="px-3 py-2 align-top">
                          <Inline text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Fragment>
      ))}
    </article>
  );
}
