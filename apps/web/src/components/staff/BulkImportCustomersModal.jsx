"use client";

import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";
import {
  buildCsvTemplate,
  parseLeadsText,
  validateParsedLead,
} from "../../lib/lead-import-parser.js";

function createBlankRow(index) {
  return {
    id: `row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    contactName: "",
    phone: "",
    email: "",
    company: "",
    summary: "",
  };
}

export default function BulkImportCustomersModal({
  locale,
  text,
  assignees,
  onClose,
  onImported,
}) {
  const fileInputRef = useRef(null);
  const [mode, setMode] = useState("paste");
  const [rawText, setRawText] = useState("");
  const [tableRows, setTableRows] = useState(() => [
    createBlankRow(0),
    createBlankRow(1),
    createBlankRow(2),
  ]);
  const [defaultRecordType, setDefaultRecordType] = useState("lead");
  const [assignmentMode, setAssignmentMode] = useState("unassigned");
  const [assigneeId, setAssigneeId] = useState("");
  const [roundRobinIds, setRoundRobinIds] = useState([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [summaryResult, setSummaryResult] = useState(null);

  const parsedRows = useMemo(() => {
    if (mode === "paste") {
      return parseLeadsText(rawText).rows;
    }
    return tableRows
      .filter((row) =>
        [row.contactName, row.phone, row.email, row.company, row.summary].some(
          (value) => value.trim().length > 0,
        ),
      )
      .map((row, index) => {
        const check = validateParsedLead(row);
        return {
          rowNumber: index + 1,
          contactName: row.contactName.trim(),
          phone: row.phone.trim(),
          email: row.email.trim().toLowerCase(),
          company: row.company.trim(),
          recordType: "",
          projectType: "",
          summary: row.summary.trim(),
          timeline: "",
          valid: check.valid,
          issues: check.issues,
        };
      });
  }, [mode, rawText, tableRows]);

  const validCount = useMemo(
    () => parsedRows.filter((row) => row.valid).length,
    [parsedRows],
  );
  const invalidCount = parsedRows.length - validCount;

  function downloadTemplate() {
    const csv = buildCsvTemplate(locale);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download =
      locale === "ar" ? "tsg-customers-template-ar.csv" : "tsg-customers-template.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function handleFileSelected(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawText(String(reader.result || ""));
      setError("");
      setSummaryResult(null);
    };
    reader.readAsText(file, "utf-8");
    event.target.value = "";
  }

  function updateTableRow(id, field, value) {
    setTableRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
    );
    setError("");
    setSummaryResult(null);
  }

  function addTableRows(count) {
    setTableRows((current) => [
      ...current,
      ...Array.from({ length: count }, (_, idx) => createBlankRow(idx)),
    ]);
  }

  function removeTableRow(id) {
    setTableRows((current) =>
      current.length <= 1 ? [createBlankRow(0)] : current.filter((row) => row.id !== id),
    );
  }

  function toggleRoundRobinMember(id) {
    setRoundRobinIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  const assignmentReady =
    assignmentMode === "unassigned" ||
    (assignmentMode === "single" && Boolean(assigneeId)) ||
    (assignmentMode === "round-robin" && roundRobinIds.length > 0);

  async function runImport() {
    if (!parsedRows.length || !validCount || !assignmentReady) return;
    setBusy(true);
    setError("");
    try {
      const payload = {
        items: parsedRows.slice(0, 500).map((row) => ({
          contactName: row.contactName,
          phone: row.phone,
          email: row.email || null,
          company: row.company || null,
          recordType: row.recordType || null,
          projectType: row.projectType || null,
          summary: row.summary || null,
          timeline: row.timeline || null,
        })),
        defaultRecordType,
        defaultLocale: locale,
        assignmentMode,
        ...(assignmentMode === "single" ? { assigneeId } : {}),
        ...(assignmentMode === "round-robin"
          ? { assigneeIds: roundRobinIds }
          : {}),
        skipDuplicates,
      };
      const result = await apiRequest("/staff/sales/leads/bulk", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setSummaryResult(result);
      onImported(result);
    } catch (value) {
      const issueText = Array.isArray(value?.issues) && value.issues.length
        ? value.issues.map((item) => item.message).filter(Boolean).slice(0, 3).join(" · ")
        : "";
      setError(issueText || value.message || text.actionError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="sales-modal-backdrop sales-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        className="sales-dialog sales-dialog-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-import-title"
      >
        <header className="sales-dialog-header">
          <div>
            <h2 id="bulk-import-title">
              <FileSpreadsheet size={20} />
              {text.bulkTitle}
            </h2>
            <p>{text.bulkIntro}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={text.close}
          >
            <X size={20} />
          </button>
        </header>

        <div className="sales-dialog-body">
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          {summaryResult && (
            <div className="sales-import-result" role="status">
              <div>
                <CheckCircle2 size={20} />
                <strong>{text.importSummary}</strong>
              </div>
              <ul>
                <li>
                  <span>{text.importedCount}:</span>{" "}
                  <strong>{summaryResult.createdCount}</strong>
                </li>
                <li>
                  <span>{text.skippedCount}:</span>{" "}
                  <strong>{summaryResult.skippedDuplicatesCount}</strong>
                </li>
                <li>
                  <span>{text.invalidCount}:</span>{" "}
                  <strong>{summaryResult.invalidCount}</strong>
                </li>
              </ul>
            </div>
          )}

          <div className="sales-bulk-controls">
            <label>
              <span>{text.defaultType}</span>
              <select
                value={defaultRecordType}
                onChange={(event) => setDefaultRecordType(event.target.value)}
              >
                <option value="lead">{text.recordTypes.lead}</option>
                <option value="customer">{text.recordTypes.customer}</option>
              </select>
            </label>

            <label>
              <span>{text.bulkAssignmentLabel}</span>
              <select
                value={assignmentMode}
                onChange={(event) => setAssignmentMode(event.target.value)}
              >
                <option value="unassigned">{text.assignModeUnassigned}</option>
                <option value="single">{text.assignModeSingle}</option>
                <option value="round-robin">
                  {text.assignModeRoundRobin}
                </option>
              </select>
            </label>

            {assignmentMode === "single" && (
              <label>
                <span>{text.chooseAssignee}</span>
                <select
                  value={assigneeId}
                  onChange={(event) => setAssigneeId(event.target.value)}
                >
                  <option value="">{text.chooseAssignee}</option>
                  {assignees.map((member) => (
                    <option value={member.id} key={member.id}>
                      {member.displayName} · {text.roles[member.role] || member.role}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {assignmentMode === "round-robin" && (
            <div className="sales-rr-picker">
              <p>{text.chooseDistributionTeam}</p>
              <div>
                {assignees.map((member) => (
                  <label key={member.id}>
                    <input
                      type="checkbox"
                      checked={roundRobinIds.includes(member.id)}
                      onChange={() => toggleRoundRobinMember(member.id)}
                    />
                    <span>
                      {member.displayName} ({text.roles[member.role] || member.role})
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <label className="sales-checkbox-inline">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(event) => setSkipDuplicates(event.target.checked)}
            />
            <span>{text.skipDuplicates}</span>
          </label>

          <div className="sales-mode-tabs">
            <button
              type="button"
              className={mode === "paste" ? "active" : ""}
              onClick={() => setMode("paste")}
            >
              {text.bulkModePaste}
            </button>
            <button
              type="button"
              className={mode === "table" ? "active" : ""}
              onClick={() => setMode("table")}
            >
              {text.bulkModeTable}
            </button>
          </div>

          {mode === "paste" ? (
            <div className="sales-paste-area">
              <div className="sales-paste-toolbar">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,text/csv,text/plain"
                  onChange={handleFileSelected}
                  hidden
                />
                <button
                  type="button"
                  className="sales-btn-secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={15} />
                  {text.uploadCsv}
                </button>
                <button
                  type="button"
                  className="sales-btn-secondary"
                  onClick={downloadTemplate}
                >
                  <Download size={15} />
                  {text.downloadTemplate}
                </button>
              </div>
              <label>
                <span>{text.pasteLabel}</span>
                <textarea
                  rows={6}
                  value={rawText}
                  onChange={(event) => {
                    setRawText(event.target.value);
                    setError("");
                    setSummaryResult(null);
                  }}
                  placeholder={text.pastePlaceholder}
                />
              </label>
            </div>
          ) : (
            <div className="sales-quick-table-wrap">
              <table className="sales-quick-table">
                <thead>
                  <tr>
                    <th>{text.name} *</th>
                    <th>{text.phone} *</th>
                    <th>{text.emailOptional}</th>
                    <th>{text.company}</th>
                    <th>{text.wantsLabel}</th>
                    <th aria-label={text.removeRow} />
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <input
                          value={row.contactName}
                          maxLength={120}
                          onChange={(event) =>
                            updateTableRow(row.id, "contactName", event.target.value)
                          }
                          placeholder={text.namePlaceholder}
                        />
                      </td>
                      <td>
                        <input
                          type="tel"
                          dir="ltr"
                          value={row.phone}
                          maxLength={40}
                          onChange={(event) =>
                            updateTableRow(row.id, "phone", event.target.value)
                          }
                          placeholder={text.phonePlaceholder}
                        />
                      </td>
                      <td>
                        <input
                          type="email"
                          dir="ltr"
                          value={row.email}
                          maxLength={320}
                          onChange={(event) =>
                            updateTableRow(row.id, "email", event.target.value)
                          }
                          placeholder={text.emailPlaceholder}
                        />
                      </td>
                      <td>
                        <input
                          value={row.company}
                          maxLength={160}
                          onChange={(event) =>
                            updateTableRow(row.id, "company", event.target.value)
                          }
                          placeholder={text.companyPlaceholder}
                        />
                      </td>
                      <td>
                        <input
                          value={row.summary}
                          maxLength={3000}
                          onChange={(event) =>
                            updateTableRow(row.id, "summary", event.target.value)
                          }
                          placeholder={text.wantsPlaceholder}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="sales-icon-btn"
                          onClick={() => removeTableRow(row.id)}
                          aria-label={text.removeRow}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="sales-quick-table-actions">
                <button
                  type="button"
                  className="sales-btn-secondary"
                  onClick={() => addTableRows(1)}
                >
                  <Plus size={15} />
                  {text.addRow}
                </button>
                <button
                  type="button"
                  className="sales-btn-secondary"
                  onClick={() => addTableRows(5)}
                >
                  {text.addFiveRows}
                </button>
              </div>
            </div>
          )}

          {parsedRows.length > 0 && (
            <div className="sales-preview-box">
              <div className="sales-preview-head">
                <strong>{text.previewTitle}</strong>
                <div>
                  <span className="sales-pill valid">
                    {validCount} {text.previewValid}
                  </span>
                  {invalidCount > 0 && (
                    <span className="sales-pill invalid">
                      {invalidCount} {text.previewInvalid}
                    </span>
                  )}
                </div>
              </div>
              <div className="sales-preview-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>{text.name}</th>
                      <th>{text.phone}</th>
                      <th>{text.company}</th>
                      <th>{text.email}</th>
                      <th>{text.wantsLabel}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRows.slice(0, 50).map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={row.valid ? "" : "is-invalid"}
                      >
                        <td>{row.rowNumber}</td>
                        <td>
                          {row.contactName || "—"}
                          {!row.valid && (
                            <small className="sales-row-error">
                              {row.issues
                                .map((issue) => text.rowIssues[issue] || issue)
                                .join(" · ")}
                            </small>
                          )}
                        </td>
                        <td dir="ltr">{row.phone || "—"}</td>
                        <td>{row.company || "—"}</td>
                        <td dir="ltr">{row.email || "—"}</td>
                        <td>{row.summary || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <footer className="sales-dialog-actions">
          <button
            type="button"
            className="sales-btn-secondary"
            onClick={onClose}
            disabled={busy}
          >
            {text.close}
          </button>
          <button
            type="button"
            className="sales-btn-primary"
            onClick={runImport}
            disabled={busy || validCount === 0 || !assignmentReady}
          >
            {busy ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <Upload size={16} />
            )}
            {busy
              ? text.importing
              : `${text.importNow}${validCount ? ` (${Math.min(validCount, 500)})` : ""}`}
          </button>
        </footer>
      </section>
    </div>
  );
}
