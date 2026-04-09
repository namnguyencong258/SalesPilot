import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DataTable } from "../components/DataTable";
import { EmptyState } from "../components/EmptyState";
import { useToast } from "../components/ToastProvider";
import { downloadAuditLogsCsv, fetchAuditLogs } from "../features/crm/crm.api";
import { crmQueryKeys } from "../features/crm/crm.query-keys";
import { getErrorMessage } from "../lib/errors";
import type { AuditLog } from "../types/crm";

export function AuditLogsPage() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState("");
  const [exporting, setExporting] = useState(false);

  const logsQuery = useQuery({
    queryKey: crmQueryKeys.auditLogs(page, entityType),
    queryFn: () =>
      fetchAuditLogs({
        page,
        limit: 20,
        entityType: entityType || undefined,
        sortOrder: "desc",
      }),
  });

  async function handleExportCsv() {
    setExporting(true);
    try {
      await downloadAuditLogsCsv(entityType || undefined);
      toast.showSuccess("CSV download started");
    } catch (error) {
      toast.showError(getErrorMessage(error, "Failed to export audit logs"));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Audit Trail</h2>
        <p className="mt-1 text-sm text-slate-600">
          Review sensitive actions and export records for compliance checks.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <select
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
          onChange={(event) => setEntityType(event.target.value)}
          value={entityType}
        >
          <option value="">All entities</option>
          <option value="lead">Lead</option>
          <option value="contact">Contact</option>
          <option value="deal">Deal</option>
          <option value="activity">Activity</option>
        </select>
        <button
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={exporting}
          onClick={() => void handleExportCsv()}
          type="button"
        >
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>
      {logsQuery.isError ? (
        <p className="text-sm text-red-600">Failed to load audit logs.</p>
      ) : (
        <DataTable<AuditLog>
          columns={[
            { key: "action", header: "Action", render: (item) => item.action },
            { key: "entity", header: "Entity", render: (item) => item.entityType },
            { key: "entityId", header: "Entity ID", render: (item) => item.entityId ?? "-" },
            { key: "actor", header: "Actor", render: (item) => item.actorId ?? "system" },
            {
              key: "createdAt",
              header: "Timestamp",
              render: (item) => new Date(item.createdAt).toLocaleString(),
            },
          ]}
          emptyMessage="No audit logs found."
          isLoading={logsQuery.isLoading}
          items={logsQuery.data?.items ?? []}
          onNext={() => setPage((prev) => prev + 1)}
          onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
          page={page}
          rowKey={(item) => item.id}
          title="Audit Logs"
          totalPages={logsQuery.data?.meta.totalPages ?? 1}
        />
      )}
      {!logsQuery.isLoading && !logsQuery.isError && (logsQuery.data?.items.length ?? 0) === 0 && (
        <EmptyState
          description="Logs will appear after create/update/delete actions."
          title="No audit records yet"
        />
      )}
    </div>
  );
}
