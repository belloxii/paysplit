import type { LucideIcon } from "lucide-react";
export function StatCard({ label, value, note, Icon }: { label: string; value: string; note: string; Icon: LucideIcon }) {
  return <article className="card stat"><div className="statrow"><span>{label}</span><i><Icon size={17}/></i></div><strong>{value}</strong><small>{note}</small></article>;
}
