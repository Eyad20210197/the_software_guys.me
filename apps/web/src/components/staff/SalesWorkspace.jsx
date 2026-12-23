"use client";

import {
  Archive,
  Check,
  CircleDollarSign,
  Clock3,
  FileSpreadsheet,
  LoaderCircle,
  Mail,
  MessageCircle,
  MessageSquarePlus,
  Pencil,
  Phone,
  RefreshCw,
  RotateCcw,
  UserPlus,
  UserRoundCheck,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";
import AddCustomerLeadModal from "./AddCustomerLeadModal.jsx";
import BulkImportCustomersModal from "./BulkImportCustomersModal.jsx";

const emptyFollowUp = { kind: "whatsapp", dueAt: "", notes: "" };
const emptyDeal = { title: "", valueAmount: "", currency: "EGP" };
const PROJECT_TYPE_OPTIONS = [
  "website",
  "web-app",
  "mobile-app",
  "ecommerce",
  "automation",
  "other",
];
const TIMELINE_OPTIONS = [
  "asap",
  "one-three-months",
  "three-six-months",
  "exploring",
];

function dateTime(value, locale) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function whatsappHref(phone) {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("01")) digits = `2${digits}`;
  return `https://wa.me/${digits}`;
}

function buildEditForm(record) {
  return {
    contactName: record.contactName || "",
    phone: record.phone || "",
    email: record.email || "",
    company: record.company || "",
    recordType: record.recordType || "lead",
    projectType: record.projectType || "",
    otherProjectType: record.otherProjectType || "",
    summary: record.summary || "",
    timeline: record.timeline || "",
  };
}

export default function SalesWorkspace({
  locale,
  text,
  user,
  initialTab = "customers",
}) {
  const manager = ["platform-admin", "sales-manager"].includes(user.role);
  const [tab, setTab] = useState(
    initialTab === "inquiries" ? "customers" : initialTab,
  );
  const [inquiries, setInquiries] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [deals, setDeals] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editingDetails, setEditingDetails] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAssigneeId, setBulkAssigneeId] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    recordType: "",
    entrySource: "",
    ownerId: "",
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
        pageSize: "100",
        archived: String(filters.archived),
      });
      if (filters.search) query.set("search", filters.search);
      if (filters.status) query.set("status", filters.status);
      if (filters.recordType) query.set("recordType", filters.recordType);
      if (filters.entrySource) query.set("entrySource", filters.entrySource);
      if (manager && filters.ownerId) query.set("ownerId", filters.ownerId);
      const lifecycleQuery = `?archived=${filters.archived}`;
      const requests = [
        apiRequest(`/staff/sales/inquiries?${query}`),
        apiRequest("/staff/sales/follow-ups"),
        apiRequest(`/staff/sales/deals${lifecycleQuery}`),
      ];
      if (manager) requests.push(apiRequest("/staff/sales/users"));
      const [inquiryData, followUpData, dealData, userData] =
        await Promise.all(requests);
      setInquiries(inquiryData.items);
      setSelectedIds((current) =>
        current.filter((id) => inquiryData.items.some((item) => item.id === id)),
      );
      setFollowUps(followUpData.followUps);
      setDeals(dealData.deals);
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
      setEditingDetails(false);
      setEditForm(buildEditForm(data.inquiry));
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
  async function runBulkAssign() {
    if (!selectedIds.length || !bulkAssigneeId) return;
    await mutate(
      "/staff/sales/inquiries/bulk-assign",
      {
        method: "POST",
        body: JSON.stringify({
          inquiryIds: selectedIds,
          assigneeId: bulkAssigneeId,
        }),
      },
      text.bulkAssigned,
      false,
    );
    setSelectedIds([]);
    setBulkAssigneeId("");
  }
  async function saveDetails(event) {
    event.preventDefault();
    if (!selected || !editForm) return;
    await mutate(
      `/staff/sales/inquiries/${selected.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          contactName: editForm.contactName.trim(),
          phone: editForm.phone.trim() || undefined,
          email: editForm.email.trim() || null,
          company: editForm.company.trim() || null,
          recordType: editForm.recordType,
          projectType: editForm.projectType || null,
          otherProjectType:
            editForm.projectType === "other"
              ? editForm.otherProjectType.trim() || null
              : null,
          summary: editForm.summary.trim() || null,
          timeline: editForm.timeline || null,
        }),
      },
      text.updated,
    );
    setEditingDetails(false);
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

  function toggleSelection(id) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function toggleSelectAll() {
    if (!inquiries.length) return;
    if (selectedIds.length === inquiries.length) setSelectedIds([]);
    else setSelectedIds(inquiries.map((item) => item.id));
  }

  const stages = ["discovery", "proposal", "negotiation", "won", "lost"];
  const selectedWhatsapp = selected ? whatsappHref(selected.phone) : null;

  return (
    <section className="sales-workspace" id="sales">
      <header className="sales-heading">
        <div>
          <h2>{text.title}</h2>
          <p>{text.intro}</p>
        </div>
        <div className="sales-heading-actions">
          <button
            type="button"
            className="sales-btn-primary"
            onClick={() => {
              setNotice("");
              setError("");
              setShowAddModal(true);
            }}
          >
            <UserPlus size={16} />
            {text.addContact}
          </button>
          {manager && (
            <button
              type="button"
              onClick={() => {
                setNotice("");
                setError("");
                setShowBulkModal(true);
              }}
            >
              <FileSpreadsheet size={16} />
              {text.bulkImport}
            </button>
          )}
          <button type="button" onClick={load} disabled={loading}>
            <RefreshCw className={loading ? "spin" : ""} size={16} />
            {text.refresh}
          </button>
        </div>
      </header>
      <nav className="sales-tabs" aria-label={text.title}>
        {["customers", "followUps", "pipeline"].map((value) => (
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
          {tab === "customers" && (
            <div id="customers">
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
                  value={filters.recordType}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      recordType: event.target.value,
                    }))
                  }
                >
                  <option value="">{text.allTypes}</option>
                  {["lead", "customer"].map((value) => (
                    <option value={value} key={value}>
                      {text.recordTypes[value]}
                    </option>
                  ))}
                </select>
                <select
                  value={filters.entrySource}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      entrySource: event.target.value,
                    }))
                  }
                >
                  <option value="">{text.allSources}</option>
                  {["website", "manual", "bulk-import"].map((value) => (
                    <option value={value} key={value}>
                      {text.entrySources[value]}
                    </option>
                  ))}
                </select>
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
                  <select
                    value={filters.ownerId}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        ownerId: event.target.value,
                      }))
                    }
                  >
                    <option value="">{text.allOwners}</option>
                    {assignees.map((member) => (
                      <option value={member.id} key={member.id}>
                        {member.displayName}
                      </option>
                    ))}
                  </select>
                )}
                {manager && (
                  <label>
                    <input
                      type="checkbox"
                      checked={filters.archived}
                      onChange={(event) => {
                        setSelectedIds([]);
                        setFilters((current) => ({
                          ...current,
                          archived: event.target.checked,
                        }));
                      }}
                    />
                    {text.archived}
                  </label>
                )}
              </div>

              {manager && !filters.archived && inquiries.length > 0 && (
                <div className="sales-bulk-bar">
                  <button
                    type="button"
                    className="sales-select-toggle"
                    onClick={toggleSelectAll}
                  >
                    {selectedIds.length === inquiries.length
                      ? text.clearSelection
                      : text.selectAll}
                  </button>
                  {selectedIds.length > 0 && (
                    <div className="sales-bulk-assign-controls">
                      <span className="sales-selected-badge">
                        {selectedIds.length} {text.selectedCount}
                      </span>
                      <select
                        value={bulkAssigneeId}
                        onChange={(event) =>
                          setBulkAssigneeId(event.target.value)
                        }
                      >
                        <option value="">{text.chooseAssignee}</option>
                        {assignees.map((member) => (
                          <option value={member.id} key={member.id}>
                            {member.displayName} · {text.roles[member.role] || member.role}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="sales-btn-primary"
                        disabled={!bulkAssigneeId || busy}
                        onClick={runBulkAssign}
                      >
                        <UserRoundCheck size={15} />
                        {text.assignSelected}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!inquiries.length ? (
                <p className="sales-empty">{text.emptyInquiries}</p>
              ) : (
                <div className="sales-inquiry-list">
                  {inquiries.map((item) => {
                    const checked = selectedIds.includes(item.id);
                    return (
                      <article
                        className={`sales-lead-card ${checked ? "is-selected" : ""}`}
                        key={item.id}
                      >
                        {manager && !filters.archived && (
                          <label className="sales-card-check">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelection(item.id)}
                              aria-label={item.contactName}
                            />
                          </label>
                        )}
                        <button
                          type="button"
                          className="sales-card-body"
                          onClick={() => openInquiry(item.id)}
                        >
                          <div className="sales-card-badges">
                            <span className={`sales-status ${item.salesStatus}`}>
                              {text.statuses[item.salesStatus]}
                            </span>
                            <span
                              className={`sales-type-badge ${item.recordType || "lead"}`}
                            >
                              {text.recordTypes[item.recordType || "lead"]}
                            </span>
                            <span className="sales-source-badge">
                              {text.entrySources[item.entrySource || "website"]}
                            </span>
                          </div>
                          <strong>{item.contactName}</strong>
                          <small className="sales-card-contact">
                            {item.phone && <span dir="ltr">{item.phone}</span>}
                            {item.company && <span> · {item.company}</span>}
                            {!item.company && item.email && (
                              <span dir="ltr"> · {item.email}</span>
                            )}
                          </small>
                          {item.summary ? (
                            <p>{item.summary}</p>
                          ) : item.projectType ? (
                            <p>
                              {text.projectTypes[item.projectType] ||
                                item.projectType}
                            </p>
                          ) : (
                            <p className="sales-card-muted">
                              {text.noNeedsYet}
                            </p>
                          )}
                          <footer>
                            <span>
                              {item.owner?.displayName || text.unassigned}
                            </span>
                            <time>{dateTime(item.submittedAt, locale)}</time>
                          </footer>
                        </button>
                      </article>
                    );
                  })}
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
        </>
      )}

      {showAddModal && (
        <AddCustomerLeadModal
          locale={locale}
          text={text}
          manager={manager}
          assignees={assignees}
          onClose={() => setShowAddModal(false)}
          onCreated={async (result) => {
            setShowAddModal(false);
            setNotice(
              result.duplicateWarning
                ? text.contactCreatedDuplicate
                : text.contactCreated,
            );
            setTab("customers");
            await load();
          }}
        />
      )}

      {showBulkModal && (
        <BulkImportCustomersModal
          locale={locale}
          text={text}
          assignees={assignees}
          onClose={() => setShowBulkModal(false)}
          onImported={async () => {
            setTab("customers");
            await load();
          }}
        />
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
                <div className="sales-card-badges">
                  <span className={`sales-status ${selected.salesStatus}`}>
                    {text.statuses[selected.salesStatus]}
                  </span>
                  <span
                    className={`sales-type-badge ${selected.recordType || "lead"}`}
                  >
                    {text.recordTypes[selected.recordType || "lead"]}
                  </span>
                  <span className="sales-source-badge">
                    {text.entrySources[selected.entrySource || "website"]}
                  </span>
                </div>
                <h2 id="sales-detail-title">{selected.contactName}</h2>
                <p>
                  {selected.company ||
                    selected.phone ||
                    selected.email ||
                    text.noCompany}
                </p>
              </div>
              <div className="sales-detail-head-actions">
                <button
                  type="button"
                  className="sales-edit-toggle"
                  onClick={() => {
                    setEditForm(buildEditForm(selected));
                    setEditingDetails((value) => !value);
                  }}
                >
                  <Pencil size={15} />
                  {editingDetails ? text.cancel : text.editDetails}
                </button>
                <button
                  type="button"
                  className="sales-detail-close"
                  onClick={() => setSelected(null)}
                  aria-label={text.close}
                >
                  ×
                </button>
              </div>
            </header>

            {editingDetails && editForm ? (
              <form className="sales-edit-form" onSubmit={saveDetails}>
                <div className="sales-segment">
                  {["lead", "customer"].map((type) => (
                    <label
                      key={type}
                      className={editForm.recordType === type ? "active" : ""}
                    >
                      <input
                        type="radio"
                        name="editRecordType"
                        value={type}
                        checked={editForm.recordType === type}
                        onChange={() =>
                          setEditForm((current) => ({
                            ...current,
                            recordType: type,
                          }))
                        }
                      />
                      <span>{text.recordTypes[type]}</span>
                    </label>
                  ))}
                </div>
                <div className="sales-form-grid">
                  <label>
                    <span>{text.name} *</span>
                    <input
                      required
                      maxLength={120}
                      value={editForm.contactName}
                      onChange={(event) =>
                        setEditForm((current) => ({
                          ...current,
                          contactName: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    <span>{text.phone} *</span>
                    <input
                      type="tel"
                      dir="ltr"
                      required={Boolean(selected.phone)}
                      maxLength={40}
                      value={editForm.phone}
                      onChange={(event) =>
                        setEditForm((current) => ({
                          ...current,
                          phone: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    <span>{text.emailOptional}</span>
                    <input
                      type="email"
                      dir="ltr"
                      maxLength={320}
                      value={editForm.email}
                      onChange={(event) =>
                        setEditForm((current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    <span>{text.company}</span>
                    <input
                      maxLength={160}
                      value={editForm.company}
                      onChange={(event) =>
                        setEditForm((current) => ({
                          ...current,
                          company: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    <span>{text.projectType}</span>
                    <select
                      value={editForm.projectType}
                      onChange={(event) =>
                        setEditForm((current) => ({
                          ...current,
                          projectType: event.target.value,
                        }))
                      }
                    >
                      <option value="">{text.notSpecified}</option>
                      {PROJECT_TYPE_OPTIONS.map((value) => (
                        <option value={value} key={value}>
                          {text.projectTypes[value]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>{text.timeline}</span>
                    <select
                      value={editForm.timeline}
                      onChange={(event) =>
                        setEditForm((current) => ({
                          ...current,
                          timeline: event.target.value,
                        }))
                      }
                    >
                      <option value="">{text.notSpecified}</option>
                      {TIMELINE_OPTIONS.map((value) => (
                        <option value={value} key={value}>
                          {text.timelines[value]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {editForm.projectType === "other" && (
                  <label>
                    <span>{text.otherProjectType}</span>
                    <input
                      maxLength={80}
                      value={editForm.otherProjectType}
                      onChange={(event) =>
                        setEditForm((current) => ({
                          ...current,
                          otherProjectType: event.target.value,
                        }))
                      }
                    />
                  </label>
                )}
                <label>
                  <span>{text.wantsLabel}</span>
                  <textarea
                    rows={3}
                    maxLength={3000}
                    value={editForm.summary}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        summary: event.target.value,
                      }))
                    }
                    placeholder={text.wantsPlaceholder}
                  />
                </label>
                <div className="sales-dialog-actions">
                  <button
                    type="button"
                    className="sales-btn-secondary"
                    onClick={() => setEditingDetails(false)}
                    disabled={busy}
                  >
                    {text.cancel}
                  </button>
                  <button
                    type="submit"
                    className="sales-btn-primary"
                    disabled={busy}
                  >
                    {text.saveChanges}
                  </button>
                </div>
              </form>
            ) : (
              <div className="sales-detail-summary">
                {selected.summary ? (
                  <p>{selected.summary}</p>
                ) : (
                  <p className="sales-card-muted">{text.noNeedsYet}</p>
                )}
                {selected.phone && (
                  <div className="sales-quick-contact-row">
                    <a
                      className="sales-quick-link"
                      href={`tel:${selected.phone}`}
                    >
                      <Phone size={15} />
                      {text.callAction}
                    </a>
                    {selectedWhatsapp && (
                      <a
                        className="sales-quick-link is-whatsapp"
                        href={selectedWhatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle size={15} />
                        {text.whatsappAction}
                      </a>
                    )}
                    {selected.email && (
                      <a
                        className="sales-quick-link"
                        href={`mailto:${selected.email}`}
                      >
                        <Mail size={15} />
                        {text.email}
                      </a>
                    )}
                  </div>
                )}
                <dl>
                  <div>
                    <dt>{text.phone}</dt>
                    <dd dir="ltr">
                      {selected.phone ? (
                        <a href={`tel:${selected.phone}`}>{selected.phone}</a>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>{text.email}</dt>
                    <dd dir="ltr">
                      {selected.email ? (
                        <a href={`mailto:${selected.email}`}>{selected.email}</a>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  {selected.projectType && (
                    <div>
                      <dt>{text.projectType}</dt>
                      <dd>
                        {text.projectTypes[selected.projectType] ||
                          selected.projectType}
                        {selected.otherProjectType
                          ? ` — ${selected.otherProjectType}`
                          : ""}
                      </dd>
                    </div>
                  )}
                  {selected.timeline && (
                    <div>
                      <dt>{text.timeline}</dt>
                      <dd>
                        {text.timelines[selected.timeline] || selected.timeline}
                      </dd>
                    </div>
                  )}
                  {selected.budgetRange && (
                    <div>
                      <dt>{text.budget}</dt>
                      <dd>{selected.budgetRange}</dd>
                    </div>
                  )}
                  {selected.createdBy && (
                    <div>
                      <dt>{text.addedBy}</dt>
                      <dd>{selected.createdBy.displayName}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            {manager && (
              <div className="sales-assign">
                <select
                  value={assigneeId}
                  onChange={(event) => setAssigneeId(event.target.value)}
                >
                  <option value="">{text.chooseAssignee}</option>
                  {assignees.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.displayName} · {text.roles[item.role] || item.role}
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
              {![
                ...(selected.assignments || []),
                ...(selected.notes || []),
                ...(selected.followUps || []),
                ...(selected.deal?.stageHistory || []),
              ].length ? (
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
