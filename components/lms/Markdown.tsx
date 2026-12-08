import { Fragment } from "react";
import { parseInline, parseMarkdown, type Inline, type MdBlock } from "@/lib/lms/markdown";

// Рендер простого markdown урока в React-элементы (без innerHTML). Работает и на сервере, и в браузере.

function Inl({ xs }: { xs: Inline[] }) {
  return (
    <>
      {xs.map((x, i) => {
        switch (x.t) {
          case "text":
            return <Fragment key={i}>{x.v}</Fragment>;
          case "b":
            return (
              <strong key={i} className="font-bold text-ink">
                <Inl xs={x.c} />
              </strong>
            );
          case "i":
            return (
              <em key={i}>
                <Inl xs={x.c} />
              </em>
            );
          case "code":
            return (
              <code key={i} className="whitespace-pre-wrap break-words rounded-chip bg-surface-2 px-1.5 py-0.5 font-mono text-[0.88em] text-ink">
                {x.v}
              </code>
            );
          case "math":
            return (
              <span key={i} className="whitespace-nowrap font-serif text-[1.05em] italic text-ink">
                {x.v}
              </span>
            );
          case "a":
            return (
              <a key={i} href={x.href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-pri-text underline underline-offset-2">
                <Inl xs={x.c} />
              </a>
            );
        }
      })}
    </>
  );
}

/** Строка с разметкой (вопросы, варианты ответов). */
export function MdInline({ text }: { text: string }) {
  return <Inl xs={parseInline(text)} />;
}

function Blk({ b }: { b: MdBlock }) {
  switch (b.type) {
    case "h": {
      const cls = b.level === 1 ? "text-[24px]" : b.level === 2 ? "text-[21px]" : "text-[17px]";
      const Tag = b.level === 1 ? "h2" : b.level === 2 ? "h3" : "h4";
      return (
        <Tag className={`h-display mt-6 first:mt-0 ${cls}`}>
          <Inl xs={b.c} />
        </Tag>
      );
    }
    case "p":
      return (
        <p className="mt-3 first:mt-0">
          <Inl xs={b.c} />
        </p>
      );
    case "ul":
    case "ol": {
      const Tag = b.type;
      return (
        <Tag className={`mt-3 flex flex-col gap-1.5 pl-6 first:mt-0 ${b.type === "ul" ? "list-disc" : "list-decimal"} marker:text-muted`} start={b.type === "ol" ? b.start : undefined}>
          {b.items.map((it, i) => (
            <li key={i} className="pl-1">
              <Inl xs={it} />
            </li>
          ))}
        </Tag>
      );
    }
    case "quote":
      return (
        <blockquote className="mt-4 rounded-field border-l-4 border-pri bg-pri-soft px-4 py-3 text-ink first:mt-0">
          {b.c.map((line, i) => (line.length ? <p key={i} className="mt-2 first:mt-0"><Inl xs={line} /></p> : null))}
        </blockquote>
      );
    case "code":
      return (
        <pre className="mt-3 overflow-x-auto rounded-field border border-line bg-surface-2 px-4 py-3 font-mono text-[13.5px] leading-relaxed text-ink first:mt-0" tabIndex={0}>
          <code>{b.text}</code>
        </pre>
      );
    case "table":
      return (
        <div className="mt-3 overflow-x-auto first:mt-0" tabIndex={0}>
          <table className="w-full min-w-[320px] border-collapse text-[14.5px]">
            <thead>
              <tr>
                {b.head.map((c, i) => (
                  <th key={i} className="border-b-2 border-line px-3 py-2 text-left font-bold text-ink-2">
                    <Inl xs={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, ri) => (
                <tr key={ri} className="border-b border-line last:border-0">
                  {r.map((c, i) => (
                    <td key={i} className="px-3 py-2 align-top">
                      <Inl xs={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "hr":
      return <hr className="my-5 border-line" />;
  }
}

/** Текст урока. */
export default function Markdown({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`text-[16px] leading-relaxed text-ink-2 ${className}`}>
      {parseMarkdown(text).map((b, i) => (
        <Blk key={i} b={b} />
      ))}
    </div>
  );
}
