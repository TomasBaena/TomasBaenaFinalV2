import ReactMarkdown from "react-markdown";

/**
 * Minimal dark-theme markdown renderer for note/project bodies.
 * Styled with Tailwind to match the rest of the site.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      components={{
        h1: ({ node: _node, ...props }) => (
          <h1 className="mb-4 mt-10 font-serif text-2xl font-medium tracking-tight first:mt-0" {...props} />
        ),
        h2: ({ node: _node, ...props }) => (
          <h2 className="mb-3 mt-10 font-serif text-xl font-medium tracking-tight" {...props} />
        ),
        h3: ({ node: _node, ...props }) => (
          <h3 className="mb-2 mt-8 font-serif text-lg font-medium tracking-tight" {...props} />
        ),
        p: ({ node: _node, ...props }) => <p className="my-4 leading-8 text-neutral-200" {...props} />,
        a: ({ node: _node, ...props }) => (
          <a className="text-violet-300 underline underline-offset-4 hover:text-violet-200" {...props} />
        ),
        ul: ({ node: _node, ...props }) => <ul className="my-4 list-disc space-y-2 pl-6" {...props} />,
        ol: ({ node: _node, ...props }) => <ol className="my-4 list-decimal space-y-2 pl-6" {...props} />,
        li: ({ node: _node, ...props }) => <li className="leading-8 text-neutral-200" {...props} />,
        strong: ({ node: _node, ...props }) => <strong className="font-semibold text-neutral-100" {...props} />,
        em: ({ node: _node, ...props }) => <em className="italic" {...props} />,
        blockquote: ({ node: _node, ...props }) => (
          <blockquote className="my-4 border-l-2 border-violet-500/50 pl-4 italic text-neutral-400" {...props} />
        ),
        code: ({ node: _node, ...props }) => (
          <code className="rounded bg-neutral-900 px-1.5 py-0.5 font-mono text-sm text-neutral-200" {...props} />
        ),
        pre: ({ node: _node, ...props }) => (
          <pre className="my-4 overflow-x-auto rounded-lg bg-neutral-900 p-4" {...props} />
        ),
        hr: ({ node: _node, ...props }) => <hr className="my-8 border-neutral-800" {...props} />,
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
