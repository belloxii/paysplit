"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  ApiError,
  ApiPage,
  Deposit,
  Transfer,
  downloadWalletStatement,
  downloadWalletStatementPdf,
  getDepositsPage,
  getTransfersPage,
} from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const PAGE_SIZE = 20;
const money = (minor: number) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", maximumFractionDigits: 2,
}).format(minor / 100);
const when = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short",
}).format(new Date(value));
type ActivityFilter = "ALL" | "DEPOSITS" | "PAYOUTS";

function Pagination({ page, totalPages, onChange }: {
  page: number; totalPages: number; onChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="actions" style={{ justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
      <button type="button" className="secondary small" disabled={page <= 0} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="hint">Page {page + 1} of {totalPages}</span>
      <button type="button" className="secondary small" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  );
}

export default function TransactionsPage() {
  const router = useRouter();
  const [deposits, setDeposits] = useState<ApiPage<Deposit> | null>(null);
  const [transfers, setTransfers] = useState<ApiPage<Transfer> | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [filter, setFilter] = useState<ActivityFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [depositPage, setDepositPage] = useState(0);
  const [transferPage, setTransferPage] = useState(0);

  const validRange = Boolean(from && to && from <= to);
  const invalidRange = Boolean((from || to) && !validRange);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }
    if (invalidRange) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    const range = validRange ? { from, to } : {};
    const status = statusFilter === "ALL" ? {} : { status: statusFilter };
    Promise.all([
      getDepositsPage({ ...range, ...status, query: appliedQuery, page: depositPage, size: PAGE_SIZE }),
      getTransfersPage({ ...range, ...status, query: appliedQuery, page: transferPage, size: PAGE_SIZE }),
    ])
      .then(([depositResult, transferResult]) => {
        if (active) {
          setDeposits(depositResult);
          setTransfers(transferResult);
        }
      })
      .catch((cause) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          clearAccessToken();
          router.replace("/login");
        } else {
          setError(cause instanceof Error ? cause.message : "Unable to load activity.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [router, from, to, validRange, invalidRange, depositPage, transferPage, appliedQuery, statusFilter]);

  const filteredDeposits = deposits?.content ?? [];
  const filteredTransfers = transfers?.content ?? [];

  async function download(format: "csv" | "pdf") {
    setDownloading(format === "csv");
    setDownloadingPdf(format === "pdf");
    setError("");
    try {
      const end = to ? new Date(`${to}T12:00:00`) : new Date();
      const start = from ? new Date(`${from}T12:00:00`) : new Date(end);
      if (!from) start.setDate(start.getDate() - 30);
      const localDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      const startDate = localDate(start);
      const endDate = localDate(end);
      if (format === "pdf") await downloadWalletStatementPdf(startDate, endDate);
      else await downloadWalletStatement(startDate, endDate);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to download statement.");
    } finally {
      setDownloading(false);
      setDownloadingPdf(false);
    }
  }

  function changeFrom(value: string) {
    setFrom(value);
    setDepositPage(0);
    setTransferPage(0);
  }
  function changeTo(value: string) {
    setTo(value);
    setDepositPage(0);
    setTransferPage(0);
  }

  return (
    <WorkspaceShell>
      <PageHeading
        eyebrow="ACCOUNT ACTIVITY"
        title="Transactions"
        description="Review incoming deposits and outgoing payout transfers from your account."
        action={
          <div className="actions">
            <button className="secondary" disabled={downloading || downloadingPdf || invalidRange} onClick={() => void download("csv")}>
              {downloading ? "Preparing…" : "CSV statement"}
            </button>
            <button className="secondary" disabled={downloading || downloadingPdf || invalidRange} onClick={() => void download("pdf")}>
              {downloadingPdf ? "Preparing…" : "PDF statement"}
            </button>
          </div>
        }
      />
      {error && <p className="error" role="alert">{error}</p>}
      <section className="card transaction-hub" style={{ marginTop: 20, padding: "clamp(16px, 2.5vw, 28px)" }}>
        <div className="transaction-toolbar">
          <div className="transaction-tabs" role="tablist" aria-label="Transaction type">
            {(["ALL", "DEPOSITS", "PAYOUTS"] as ActivityFilter[]).map((item) => (
              <button
                type="button"
                role="tab"
                aria-selected={filter === item}
                className={filter === item ? "transaction-tab active" : "transaction-tab"}
                key={item}
                onClick={() => setFilter(item)}
              >
                {item === "ALL" ? "All activity" : item === "DEPOSITS" ? "Incoming" : "Outgoing"}
                <span>{item === "ALL"
                  ? (deposits?.totalElements ?? 0) + (transfers?.totalElements ?? 0)
                  : item === "DEPOSITS" ? deposits?.totalElements ?? 0 : transfers?.totalElements ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="actions" style={{ alignItems: "center",flexWrap:"wrap" }}>
            <form className="actions" onSubmit={event=>{event.preventDefault();setAppliedQuery(query.trim());setDepositPage(0);setTransferPage(0);}}>
              <label className="transaction-search">
                <Search size={15} />
                <input aria-label="Search all transactions" placeholder="Search references, banks or narration" value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
              <button type="submit" className="secondary">Search</button>
            </form>
            <select id="transaction-status" aria-label="Filter by transaction status" value={statusFilter} onChange={(event) => {setStatusFilter(event.target.value);setDepositPage(0);setTransferPage(0);}}>
              <option value="ALL">All statuses</option>
              <option value="SUCCESSFUL">Successful</option>
              <option value="INITIATED">Initiated</option>
              <option value="PENDING">Pending</option>
              <option value="PENDING_REVIEW">Pending review</option>
              <option value="FAILED">Failed</option>
              <option value="SIMULATED">Simulated</option>
            </select>
          </div>
        </div>
        <div className="tworow" style={{ marginTop: 14 }}>
          <label>From date<input type="date" value={from} max={to || undefined} onChange={(event) => changeFrom(event.target.value)} /></label>
          <label>To date<input type="date" value={to} min={from || undefined} onChange={(event) => changeTo(event.target.value)} /></label>
        </div>
        <p className="hint" style={{ marginTop: 8 }}>
          {invalidRange
            ? "Choose both dates and make sure the start date is not after the end date. Leave both blank to view all activity."
            : "Search, status, date filtering and pagination are applied by the API across all matching records."}
        </p>
        {loading ? <p className="hint">Loading account activity…</p> : invalidRange ? null : (
          <>
            {(filter === "ALL" || filter === "DEPOSITS") && (
              <section className="transaction-section">
                <div className="sectiontitle">
                  <h3>Incoming deposits</h3>
                  <span>{deposits?.totalElements ?? 0} RECORDS</span>
                </div>
                {filteredDeposits.length ? (
                  <>
                    <div className="tablewrap">
                      <table>
                        <thead><tr><th>Reference</th><th>Source</th><th>Date</th><th>Amount</th><th>Allocated</th><th>Remainder</th><th>Status</th></tr></thead>
                        <tbody>{filteredDeposits.map((row) => (
                          <tr key={row.id}>
                            <td><Link className="text-action" href={`/deposits/${row.id}`}>{row.id.slice(0, 8)}</Link></td>
                            <td>{row.source === "SIMULATED" ? "Simulated test deposit" : row.source}</td>
                            <td>{when(row.receivedAt)}</td>
                            <td>{money(row.amountMinor)}</td>
                            <td>{money(row.totalAllocatedMinor)}</td>
                            <td>{money(row.remainingMinor)}</td>
                            <td><span className={row.source === "SIMULATED" ? "badge pending" : "badge success"}>{row.status}</span></td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                    <Pagination page={depositPage} totalPages={deposits?.totalPages ?? 0} onChange={setDepositPage} />
                  </>
                ) : (
                  <div className="empty">{(deposits?.totalElements ?? 0) > 0 ? "No deposits on this page match your search." : "No deposit activity in this date range."}</div>
                )}
              </section>
            )}
            {(filter === "ALL" || filter === "PAYOUTS") && (
              <section className="transaction-section">
                <div className="sectiontitle">
                  <h3>Outgoing payout transfers</h3>
                  <span>{transfers?.totalElements ?? 0} RECORDS</span>
                </div>
                {filteredTransfers.length ? (
                  <>
                    <div className="tablewrap">
                      <table>
                        <thead><tr><th>Reference</th><th>Date</th><th>Destination / narration</th><th>Amount</th><th>Status</th></tr></thead>
                        <tbody>{filteredTransfers.map((transfer) => (
                          <tr key={transfer.id}>
                            <td><Link className="text-action" href={`/transfers/${transfer.id}`}>{transfer.reference}</Link></td>
                            <td>{when(transfer.createdAt)}</td>
                            <td>{transfer.narration}</td>
                            <td>{money(transfer.amountMinor)}</td>
                            <td><span className={transfer.status.toUpperCase().includes("SUCCESS") ? "badge success" : transfer.status.toUpperCase().includes("FAILED") ? "badge failed" : "badge pending"}>{transfer.status.replaceAll("_", " ")}</span></td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                    <Pagination page={transferPage} totalPages={transfers?.totalPages ?? 0} onChange={setTransferPage} />
                  </>
                ) : (
                  <div className="empty">{(transfers?.totalElements ?? 0) > 0 ? "No payouts on this page match your search." : "No payout transfers in this date range."}</div>
                )}
              </section>
            )}
          </>
        )}
      </section>
      <p className="hint" style={{ marginTop: 16 }}>
        Statements contain wallet ledger entries for the last 30 days. Simulated deposits are test records only and do not credit wallet balances or represent a bank transfer. Raw bank account and identity information is excluded.
      </p>
    </WorkspaceShell>
  );
}
