interface CodeBlockProps {
  code: string;
  bg: string;
  border: string;
  color: string;
}

export function CodeBlock({ code, bg, border, color }: CodeBlockProps) {
  return (
    <pre
      className="overflow-x-auto rounded-[10px] border p-4 font-mono text-[13px] leading-relaxed"
      style={{ background: bg, borderColor: border, color }}
    >
      {code}
    </pre>
  );
}
