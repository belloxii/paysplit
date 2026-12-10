"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { AppNotification, getNotifications, markNotificationRead } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

type Filter = "ALL" | "UNREAD" | "READ";
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getNotifications()
      .then(data => { if (active) setItems(data); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load notifications."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  const unread = items.filter(item => !item.readAt).length;
  const visible = useMemo(() => items.filter(item => filter === "ALL" || (filter === "UNREAD" ? !item.readAt : Boolean(item.readAt))), [items, filter]);

  async function markRead(item: AppNotification) {
    setBusyId(item.id);
    setError("");
    try {
      const updated = await markNotificationRead(item.id);
      setItems(current => current.map(notification => notification.id === updated.id ? updated : notification));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update notification.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="ACCOUNT UPDATES" title="Notifications" description="Keep track of activity and important updates from your PaySplit account."/>
      {error && <p className="error" role="alert">{error}</p>}
      <section className="card" style={{ marginTop: 20 }}>
        <div className="sectiontitle"><div><h3><Bell size={16} style={{ verticalAlign: "middle", marginRight: 7 }}/>Your inbox</h3><p className="hint">In-app notifications only. Email and SMS delivery are not connected.</p></div><span>{unread} UNREAD</span></div>
        <div className="notification-filters" role="tablist" aria-label="Notification filter">
          {(["ALL", "UNREAD", "READ"] as Filter[]).map(value => <button type="button" role="tab" aria-selected={filter === value} className={filter === value ? "notification-filter active" : "notification-filter"} key={value} onClick={() => setFilter(value)}>{value[0] + value.slice(1).toLowerCase()}<span>{value === "ALL" ? items.length : value === "UNREAD" ? unread : items.length - unread}</span></button>)}
        </div>
        {loading ? <div className="empty">Loading your notifications…</div> : visible.length ? visible.map(item => (
          <article className={item.readAt ? "notification read" : "notification"} key={item.id}>
            <div className="notificationbody"><b>{item.title}</b><p>{item.body}</p><small>{dateLabel(item.createdAt)} · {item.type.replaceAll("_", " ")}</small></div>
            {!item.readAt && <button className="text-action" disabled={busyId === item.id} onClick={() => void markRead(item)}>{busyId === item.id ? "Saving…" : "Mark read"}</button>}
            {item.readAt && <span className="notification-read-label"><CheckCheck size={14}/> Read</span>}
          </article>
        )) : <div className="empty">{filter === "UNREAD" ? "You are all caught up. No unread notifications." : filter === "READ" ? "No read notifications yet." : "No notifications yet. Important account updates will appear here."}</div>}
      </section>
    </WorkspaceShell>
  );
}
