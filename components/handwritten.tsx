/** Renders the supplied HTML in Latin Modern, preserving the original markup. */
export default function Handwritten({
  html,
  as: Tag = "div",
  id,
  className,
  style,
}: {
  seed: string;
  html: string;
  as?: "div" | "h1" | "h2" | "p";
  id?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <Tag
      id={id}
      className={`font-serif ${className ?? ""}`}
      style={style}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
