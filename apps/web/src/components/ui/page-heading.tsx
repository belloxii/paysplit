export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="pagehead"><div><small>{eyebrow}</small><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
