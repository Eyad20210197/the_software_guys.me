"use client";

import {
  Archive,
  Check,
  CircleDollarSign,
  Clock3,
  LoaderCircle,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  UserRoundCheck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

const emptyFollowUp = { kind: "email", dueAt: "", notes: "" };
const emptyDeal = { title: "", valueAmount: "", currency: "EGP" };

function dateTime(value, locale) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function SalesWorkspace({ locale, text, user, initialTab = "inquiries" }) {
  const manager = ["platform-admin", "sales-manager"].includes(user.role);
  const [tab, setTab] = useState(initialTab);
  const [inquiries, setInquiries] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [deals, setDeals] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    archived: false,
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [note, setNote] = useState("");
  const [followUp, setFollowUp] = useState(emptyFollowUp);
  const [deal, setDeal] = useState(emptyDeal);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({
        page: "1",
        pageSize: "50",
        archived: String(filters.archived),
      });
      if (filters.search) query.set("search", filters.search);
      if (filters.status) query.set("status", filters.status);
      const lifecycleQuery = `?archived=${filters.archived}`;
      const requests = [
        apiRequest(`/staff/sales/inquiries?${query}`),
        apiRequest("/staff/sales/follow-ups"),
        apiRequest(`/staff/sales/deals${lifecycleQuery}`),
        apiRequest(`/staff/sales/customers${lifecycleQuery}`),
      ];
      if (manager) requests.push(apiRequest("/staff/sales/users"));
      const [inquiryData, followUpData, dealData, customerData, userData] =
        await Promise.all(requests);
      setInquiries(inquiryData.items);
      setFollowUps(followUpData.followUps);
      setDeals(dealData.deals);
      setCustomers(customerData.customers);
      if (userData) setAssignees(userData.users);
    } catch (value) {
      setError(value.message || text.loadError);
    } finally {
      setLoading(false);
    }
  }, [filters, manager, text.loadError]);

  useEffect(() => {
    load();
  }, [load]);

  async function openInquiry(id) {
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest(`/staff/sales/inquiries/${id}`);
      setSelected(data.inquiry);
      setAssigneeId(data.inquiry.ownerId || "");
    } catch (value) {
      setError(value.message);
    } finally {
      setBusy(false);
    }
  }
  async function mutate(path, options, success, reopen = true) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(path, options);
      setNotice(success);
      await load();
      if (reopen && selected) await openInquiry(selected.id);
    } catch (value) {
      setError(value.message || text.actionError);
    } finally {
      setBusy(false);
    }
  }
  async function assign() {
    await mutate(
      `/staff/sales/inquiries/${selected.id}/assign`,
      { method: "POST", body: JSON.stringify({ assigneeId }) },
      text.assigned,
    );
  }
  async function addNote(event) {
    event.preventDefault();
    await mutate(
      `/staff/sales/inquiries/${selected.id}/notes`,
      { method: "POST", body: JSON.stringify({ body: note }) },
      text.noteAdded,
    );
    setNote("");
  }
  async function schedule(event) {
    event.preventDefault();
    await mutate(
      `/staff/sales/inquiries/${selected.id}/follow-ups`,
      {
        method: "POST",
        body: JSON.stringify({
          ...followUp,
          dueAt: new Date(followUp.dueAt).toISOString(),
        }),
      },
      text.followUpAdded,
    );
    setFollowUp(emptyFollowUp);
  }
  async function createDeal(event) {
    event.preventDefault();
    await mutate(
      `/staff/sales/inquiries/${selected.id}/deals`,
      {
        method: "POST",
        body: JSON.stringify({
          ...deal,
          valueAmount:
            deal.valueAmount === "" ? null : Number(deal.valueAmount),
        }),
      },
      text.dealAdded,
    );
    setDeal(emptyDeal);
  }

  const stages = ["discovery", "proposal", "negotiation", "won", "lost"];
  return (
    <section className="sales-workspace" id="sales">
      <header className="sales-heading">
        <div>
          <h2>{text.title}</h2>
          <p>{text.intro}</p>
        </div>
        <button type="button" onClick={load} disabled={loading}>
          <RefreshCw className={loading ? "spin" : ""} size={17} />
          {text.refresh}
        </button>
      </header>
      <nav className="sales-tabs" aria-label={text.title}>
        {["inquiries", "followUps", "pipeline", "customers"].map((value) => (
          <button
            type="button"
            className={tab === value ? "active" : ""}
            onClick={() => setTab(value)}
            key={value}
          >
            {text.tabs[value]}
          </button>
        ))}
      </nav>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {notice && <p className="form-success">{notice}</p>}
      {loading ? (
        <div className="sales-loading">
          <LoaderCircle className="spin" />
        </div>
      ) : (
        <>
          {tab === "inquiries" && (
            <div id="inquiries">
              <div className="sales-filters">
                <input
                  value={filters.search}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      search: event.target.value,
                    }))
                  }
                  placeholder={text.search}
                />
                <select
                  value={filters.status}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      status: event.target.value,
                    }))
                  }
                >
                  <option value="">{text.allStatuses}</option>
                  {["unassigned", "assigned", "qualified", "closed"].map(
                    (value) => (
                      <option value={value} key={value}>
                        {text.statuses[value]}
                      </option>
                    ),
                  )}
                </select>
                {manager && (
                  <label>
                    <input
                      type="checkbox"
                      checked={filters.archived}
                      onChange={(event) =>
                        setFilters((current) => ({
                          ...current,
                          archived: event.target.checked,
                        }))
                      }
                    />
                    {text.archived}
                  </label>
                )}
              </div>
              {!inquiries.length ? (
                <p className="sales-empty">{text.emptyInquiries}</p>
              ) : (
                <div className="sales-inquiry-list">
                  {inquiries.map((item) => (
                    <button
                      type="button"
                      onClick={() => openInquiry(item.id)}
                      key={item.id}
                    >
                      <span className={`sales-status ${item.salesStatus}`}>
                        {text.statuses[item.salesStatus]}
                      </span>
                      <strong>{item.contactName}</strong>
                      <small>{item.company || item.email}</small>
                      <p>{item.summary}</p>
                      <footer>
                        <span>
                          {item.owner?.displayName || text.unassigned}
                        </span>
                        <time>{dateTime(item.submittedAt, locale)}</time>
                      </footer>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {tab === "followUps" && (
            <div className="follow-up-queue">
              {!followUps.length ? (
                <p className="sales-empty">{text.emptyFollowUps}</p>
              ) : (
                followUps.map((item) => (
                  <article key={item.id}>
                    <Clock3 size={20} />
                    <div>
                      <strong>{item.customer?.name}</strong>
                      <p>
                        {text.kinds[item.kind]} · {dateTime(item.dueAt, locale)}
                      </p>
                      <small>{item.notes}</small>
                    </div>
                    <span>{text.followUpStatuses[item.status]}</span>
                    {item.status === "pending" && (
                      <button
                        disabled={busy}
                        type="button"
                        onClick={() =>
                          mutate(
                            `/staff/sales/follow-ups/${item.id}/status`,
                            {
                              method: "PATCH",
                              body: JSON.stringify({ status: "completed" }),
                            },
                            text.followUpCompleted,
                            false,
                          )
                        }
                      >
                        <Check size={15} />
                        {text.complete}
                      </button>
                    )}
                  </article>
                ))
              )}
            </div>
          )}
          {tab === "pipeline" && (
            <>
              <SalesArchiveToggle
                manager={manager}
                filters={filters}
                setFilters={setFilters}
                text={text}
              />
              <div className="deal-pipeline">
                {stages.map((stage) => (
                  <section key={stage}>
                    <h3>
                      {text.stages[stage]}{" "}
                      <span>
                        {deals.filter((item) => item.stage === stage).length}
                      </span>
                    </h3>
                    {deals
                      .filter((item) => item.stage === stage)
                      .map((item) => (
                        <article key={item.id}>
                          <strong>{item.title}</strong>
                          <p>{item.customer?.name}</p>
                          <small>{item.owner?.displayName}</small>
                          <small>
                            {item.valueAmount
                              ? `${item.valueAmount} ${item.currency}`
                              : text.noValue}
                          </small>
                          {!item.archivedAt && (
                            <select
                              value={item.stage}
                              onChange={(event) => {
                                const next = event.target.value;
                                const lostReason =
                                  next === "lost"
                                    ? window.prompt(text.lostReason)
                                    : undefined;
                                if (next !== "lost" || lostReason)
                                  mutate(
                                    `/staff/sales/deals/${item.id}/stage`,
                                    {
                                      method: "PATCH",
                                      body: JSON.stringify({
                                        stage: next,
                                        ...(lostReason ? { lostReason } : {}),
                                      }),
                                    },
                                    text.stageChanged,
                                    false,
                                  );
                              }}
                            >
                              {stages.map((value) => (
                                <option value={value} key={value}>
                                  {text.stages[value]}
                                </option>
                              ))}
                            </select>
                          )}
                          {manager && (
                            <button
                              type="button"
                              onClick={() =>
                                mutate(
                                  `/staff/sales/deals/${item.id}/${item.archivedAt ? "restore" : "archive"}`,
                                  { method: "POST" },
                                  item.archivedAt
                                    ? text.dealRestored
                                    : text.dealArchived,
                                  false,
                                )
                              }
                            >
                              {item.archivedAt ? text.restore : text.archive}
                            </button>
                          )}
                        </article>
                      ))}
                  </section>
                ))}
              </div>
            </>
          )}
          {tab === "customers" && (
            <>
              <SalesArchiveToggle
                manager={manager}
                filters={filters}
                setFilters={setFilters}
                text={text}
              />
              <div className="customer-grid">
                {!customers.length ? (
                  <p className="sales-empty">{text.emptyCustomers}</p>
                ) : (
                  customers.map((item) => (
                    <article key={item.id}>
                      <Users size={20} />
                      <h3>{item.name}</h3>
                      <p>{item.company || text.noCompany}</p>
                      <a href={`mailto:${item.email}`}>{item.email}</a>
                      {item.phone && (
                        <a href={`tel:${item.phone}`}>{item.phone}</a>
                      )}
                      <small>{item.owner?.displayName}</small>
                      {manager && (
                        <button
                          type="button"
                          onClick={() =>
                            mutate(
                              `/staff/sales/customers/${item.id}/${item.archivedAt ? "restore" : "archive"}`,
                              { method: "POST" },
                              item.archivedAt
                                ? text.customerRestored
                                : text.customerArchived,
                              false,
                            )
                          }
                        >
                          {item.archivedAt ? text.restore : text.archive}
                        </button>
                      )}
                    </article>
                  ))
                )}
              </div>
            </>
          )}
        </>
      )}
      {selected && (
        <div
          className="sales-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            className="sales-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sales-detail-title"
          >
            <header>
              <div>
                <span className={`sales-status ${selected.salesStatus}`}>
                  {text.statuses[selected.salesStatus]}
                </span>
                <h2 id="sales-detail-title">{selected.contactName}</h2>
                <p>{selected.company || selected.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={text.close}
              >
                ×
              </button>
            </header>
            <div className="sales-detail-summary">
              <p>{selected.summary}</p>
              <dl>
                <div>
                  <dt>{text.email}</dt>
                  <dd>
                    <a href={`mailto:${selected.email}`}>{selected.email}</a>
                  </dd>
                </div>
                <div>
                  <dt>{text.phone}</dt>
                  <dd>{selected.phone || "—"}</dd>
                </div>
                <div>
                  <dt>{text.budget}</dt>
                  <dd>{selected.budgetRange || "—"}</dd>
                </div>
                <div>
                  <dt>{text.timeline}</dt>
                  <dd>{selected.timeline}</dd>
                </div>
              </dl>
            </div>
            {manager && (
              <div className="sales-assign">
                <select
                  value={assigneeId}
                  onChange={(event) => setAssigneeId(event.target.value)}
                >
                  <option value="">{text.chooseAssignee}</option>
                  {assignees.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.displayName} · {text.roles[item.role]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={assign}
                  disabled={!assigneeId || busy}
                >
                  <UserRoundCheck size={16} />
                  {text.assign}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    mutate(
                      `/staff/sales/inquiries/${selected.id}/${selected.archivedAt ? "restore" : "archive"}`,
                      { method: "POST" },
                      selected.archivedAt ? text.restored : text.archivedNotice,
                    )
                  }
                  disabled={busy}
                >
                  {selected.archivedAt ? (
                    <RotateCcw size={16} />
                  ) : (
                    <Archive size={16} />
                  )}
                  {selected.archivedAt ? text.restore : text.archive}
                </button>
              </div>
            )}
            {selected.ownerId && (
              <div className="sales-detail-actions">
                <form onSubmit={addNote}>
                  <h3>
                    <MessageSquarePlus size={18} />
                    {text.addNote}
                  </h3>
                  <textarea
                    required
                    maxLength={3000}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder={text.notePlaceholder}
                  />
                  <button disabled={busy}>{text.saveNote}</button>
                </form>
                <form onSubmit={schedule}>
                  <h3>
                    <Clock3 size={18} />
                    {text.scheduleFollowUp}
                  </h3>
                  <select
                    value={followUp.kind}
                    onChange={(event) =>
                      setFollowUp((current) => ({
                        ...current,
                        kind: event.target.value,
                      }))
                    }
                  >
                    {Object.entries(text.kinds).map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="datetime-local"
                    required
                    value={followUp.dueAt}
                    onChange={(event) =>
                      setFollowUp((current) => ({
                        ...current,
                        dueAt: event.target.value,
                      }))
                    }
                  />
                  <input
                    value={followUp.notes}
                    maxLength={1000}
                    onChange={(event) =>
                      setFollowUp((current) => ({
                        ...current,
                        notes: event.target.value,
                      }))
                    }
                    placeholder={text.followUpNotes}
                  />
                  <button disabled={busy}>{text.schedule}</button>
                </form>
                {!selected.deal && (
                  <form onSubmit={createDeal}>
                    <h3>
                      <CircleDollarSign size={18} />
                      {text.createDeal}
                    </h3>
                    <input
                      required
                      maxLength={180}
                      value={deal.title}
                      onChange={(event) =>
                        setDeal((current) => ({
                          ...current,
                          title: event.target.value,
                        }))
                      }
                      placeholder={text.dealTitle}
                    />
                    <div>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={deal.valueAmount}
                        onChange={(event) =>
                          setDeal((current) => ({
                            ...current,
                            valueAmount: event.target.value,
                          }))
                        }
                        placeholder={text.value}
                      />
                      <select
                        value={deal.currency}
                        onChange={(event) =>
                          setDeal((current) => ({
                            ...current,
                            currency: event.target.value,
                          }))
                        }
                      >
                        {["EGP", "USD", "EUR"].map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </div>
                    <button disabled={busy}>{text.create}</button>
                  </form>
                )}
              </div>
            )}
            <div className="sales-activity">
              <h3>{text.activity}</h3>
              {![...(selected.assignments || []), ...(selected.notes || [])]
                .length ? (
                <p>{text.noActivity}</p>
              ) : (
                <>
                  {selected.notes?.map((item) => (
                    <article key={item.id}>
                      <MessageSquarePlus size={16} />
                      <div>
                        <strong>{item.author?.displayName}</strong>
                        <p>{item.body}</p>
                        <time>{dateTime(item.createdAt, locale)}</time>
                      </div>
                    </article>
                  ))}
                  {selected.assignments?.map((item) => (
                    <article key={item.id}>
                      <UserRoundCheck size={16} />
                      <div>
                        <strong>
                          {text.assignedTo} {item.assignee?.displayName}
                        </strong>
                        <p>
                          {text.by} {item.assignedBy?.displayName}
                        </p>
                        <time>{dateTime(item.createdAt, locale)}</time>
                      </div>
                    </article>
                  ))}
                  {selected.followUps?.map((item) => (
                    <article key={item.id}>
                      <Clock3 size={16} />
                      <div>
                        <strong>
                          {text.followUpActivity}:{" "}
                          {text.followUpStatuses[item.status]}
                        </strong>
                        <p>
                          {text.kinds[item.kind]} ·{" "}
                          {dateTime(item.dueAt, locale)}
                        </p>
                      </div>
                    </article>
                  ))}
                  {selected.deal?.stageHistory?.map((item) => (
                    <article key={item.id}>
                      <CircleDollarSign size={16} />
                      <div>
                        <strong>
                          {text.stageActivity}: {text.stages[item.toStage]}
                        </strong>
                        <p>{item.changedBy?.displayName}</p>
                        <time>{dateTime(item.createdAt, locale)}</time>
                      </div>
                    </article>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function SalesArchiveToggle({ manager, filters, setFilters, text }) {
  if (!manager) return null;
  return (
    <label className="sales-archive-toggle">
      <input
        type="checkbox"
        checked={filters.archived}
        onChange={(event) =>
          setFilters((current) => ({
            ...current,
            archived: event.target.checked,
          }))
        }
      />
      {text.archived}
    </label>
  );
}
