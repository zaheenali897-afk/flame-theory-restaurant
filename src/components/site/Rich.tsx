import Link from "next/link";

/** [words](/menu) and [words](https://example.com) become links. Any other address stays as plain text. */
function inline(text: string) {
  return text.split(/(\[[^\]\n]+\]\((?:\/(?!\/)|https:\/\/)[^\s)]*\))/).map((part, i) => {
    const m = i % 2 ? part.match(/^\[(.+)\]\((.+)\)$/) : null;
    if (!m) return part;
    return m[2].startsWith("/") ? <Link key={i} href={m[2]} className="link">{m[1]}</Link> : <a key={i} href={m[2]} className="link" target="_blank" rel="noopener noreferrer">{m[1]}</a>;
  });
}

/** Headings, bullets and paragraphs from plain text. Text is never treated as HTML. */
export function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) out.push(<ul key={out.length} className="my-5 list-disc space-y-2 pl-6">{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = []; };
  for (const block of text.split("\n")) {
    const line = block.trim();
    if (line.startsWith("- ")) { list.push(line.slice(2)); continue; }
    flush();
    if (line.startsWith("## ")) out.push(<h2 key={out.length} className="mb-3 mt-12 text-3xl first:mt-0">{inline(line.slice(3))}</h2>);
    else if (line) out.push(<p key={out.length} className="my-4">{inline(line)}</p>);
  }
  flush();
  return <div className="reading">{out}</div>;
}
