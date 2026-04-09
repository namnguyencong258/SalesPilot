import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DataTable } from "../components/DataTable";
import { EmptyState } from "../components/EmptyState";
import { Modal } from "../components/Modal";
import { useToast } from "../components/ToastProvider";
import { createLead, deleteLead, fetchLeads, updateLead } from "../features/crm/crm.api";
import { crmQueryKeys } from "../features/crm/crm.query-keys";
import { createLeadSchema } from "../features/crm/crm.validators";
import { getErrorMessage } from "../lib/errors";
import type { Lead } from "../types/crm";

export function LeadsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [formError, setFormError] = useState("");
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [editStatus, setEditStatus] = useState<Lead["status"]>("new");
  const queryClient = useQueryClient();
  const toast = useToast();

  const leadsQuery = useQuery({
    queryKey: crmQueryKeys.leads(page, q, status),
    queryFn: () => fetchLeads({ page, limit: 10, q, status, sortBy: "createdAt", sortOrder: "desc" }),
  });

  const createMutation = useMutation({
    mutationFn: () => createLead({ fullName, email, company, status: "new" }),
    onSuccess: () => {
      setIsCreateOpen(false);
      setFormError("");
      setFullName("");
      setEmail("");
      setCompany("");
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.leadsList() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.summary() });
      toast.showSuccess("Lead created");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to create lead")),
  });

  const editMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { status?: "new" | "contacted" | "qualified" | "unqualified" };
    }) => updateLead(id, payload),
    onSuccess: () => {
      setEditingLead(null);
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.leadsList() });
      toast.showSuccess("Lead updated");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to update lead")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteLead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.leadsList() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.summary() });
      toast.showSuccess("Lead deleted");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to delete lead")),
  });

  const snoozeFollowUpMutation = useMutation({
    mutationFn: (id: string) =>
      updateLead(id, { followUpAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.leadsList() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.summary() });
      toast.showSuccess("Follow-up moved by 3 days");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to update follow-up")),
  });

  const temperatureTone: Record<"hot" | "warm" | "cold", string> = {
    hot: "bg-red-100 text-red-700 border-red-200",
    warm: "bg-amber-100 text-amber-700 border-amber-200",
    cold: "bg-sky-100 text-sky-700 border-sky-200",
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Lead Management</h2>
        <p className="mt-1 text-sm text-slate-600">
          Track and qualify incoming leads before converting to opportunities.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Tip: use <span className="font-semibold">Follow-up +3d</span> to reschedule reminders,
          and use <span className="font-semibold">Create deal</span> on qualified leads.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
          onClick={() => setIsCreateOpen(true)}
          type="button"
        >
          New lead
        </button>
      </div>
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search leads..."
          value={q}
        />
        <select
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
          onChange={(event) => setStatus(event.target.value)}
          value={status}
        >
          <option value="">All statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="unqualified">Unqualified</option>
        </select>
      </div>
      {leadsQuery.isError ? (
        <p className="text-sm text-red-600">Failed to load leads.</p>
      ) : (
        <DataTable<Lead>
        columns={[
          { key: "name", header: "Name", render: (item) => item.fullName },
          { key: "email", header: "Email", render: (item) => item.email ?? "-" },
          { key: "company", header: "Company", render: (item) => item.company ?? "-" },
          { key: "status", header: "Status", render: (item) => item.status },
          {
            key: "score",
            header: "Lead Score",
            render: (item) => (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">{item.leadScore ?? 0}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs font-semibold uppercase ${
                    temperatureTone[item.temperature ?? "cold"]
                  }`}
                >
                  {item.temperature ?? "cold"}
                </span>
              </div>
            ),
          },
          {
            key: "followUp",
            header: "Follow-up",
            render: (item) => {
              if (!item.followUpAt) return <span className="text-slate-500">-</span>;
              const overdue = new Date(item.followUpAt).getTime() < Date.now();
              return (
                <span className={overdue ? "font-medium text-red-600" : "text-slate-700"}>
                  {new Date(item.followUpAt).toLocaleDateString()}
                  {overdue ? " (overdue)" : ""}
                </span>
              );
            },
          },
          {
            key: "actions",
            header: "Actions",
            render: (item) => (
              <div className="space-x-2">
                <button
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  onClick={() => {
                    setEditingLead(item);
                    setEditStatus(item.status);
                  }}
                  type="button"
                >
                  Edit
                </button>
                <button
                  className="rounded-md border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
                  disabled={snoozeFollowUpMutation.isPending}
                  onClick={() => snoozeFollowUpMutation.mutate(item.id)}
                  type="button"
                >
                  Follow-up +3d
                </button>
                {item.status === "qualified" && (
                  <button
                    className="rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
                    onClick={() => navigate("/deals", { state: { leadId: item.id, openCreate: true } })}
                    type="button"
                  >
                    Create deal
                  </button>
                )}
                <button
                  className="rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition hover:bg-red-100"
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    if (window.confirm("Delete this lead?")) {
                      deleteMutation.mutate(item.id);
                    }
                  }}
                  type="button"
                >
                  Delete
                </button>
              </div>
            ),
          },
        ]}
        items={leadsQuery.data?.items ?? []}
        isLoading={leadsQuery.isLoading}
        emptyMessage="No leads found for the current filters."
        rowKey={(item) => item.id}
        onNext={() => setPage((prev) => prev + 1)}
        onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
        page={page}
        title="Leads"
        totalPages={leadsQuery.data?.meta.totalPages ?? 1}
      />
      )}
      {!leadsQuery.isLoading && !leadsQuery.isError && (leadsQuery.data?.items?.length ?? 0) === 0 && (
        <EmptyState
          description="Create your first lead or adjust search filters."
          title="No leads yet"
        />
      )}
      <Modal onClose={() => setEditingLead(null)} open={Boolean(editingLead)} title="Edit Lead Status">
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Status</span>
          <select
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setEditStatus(event.target.value as Lead["status"])}
            value={editStatus}
          >
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="qualified">Qualified</option>
            <option value="unqualified">Unqualified</option>
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <button className="rounded border border-slate-300 px-3 py-1.5 text-sm" onClick={() => setEditingLead(null)} type="button">
            Cancel
          </button>
          <button
            className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
            disabled={!editingLead || editMutation.isPending}
            onClick={() =>
              editingLead &&
              editMutation.mutate({
                id: editingLead.id,
                payload: { status: editStatus },
              })
            }
            type="button"
          >
            {editMutation.isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </Modal>
      <Modal onClose={() => setIsCreateOpen(false)} open={isCreateOpen} title="Create Lead">
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Full name</span>
          <input
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setFullName(event.target.value)}
            value={fullName}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Email</span>
          <input
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setEmail(event.target.value)}
            value={email}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Company</span>
          <input
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setCompany(event.target.value)}
            value={company}
          />
        </label>
        {formError && <p className="text-sm text-red-600">{formError}</p>}
        <div className="flex justify-end gap-2">
          <button className="rounded border border-slate-300 px-3 py-1.5 text-sm" onClick={() => setIsCreateOpen(false)} type="button">
            Cancel
          </button>
          <button
            className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
            disabled={createMutation.isPending}
            onClick={() => {
              const parsed = createLeadSchema.safeParse({ fullName, email, company });
              if (!parsed.success) {
                setFormError(parsed.error.issues[0]?.message ?? "Invalid form data.");
                return;
              }
              setFormError("");
              createMutation.mutate();
            }}
            type="button"
          >
            {createMutation.isPending ? "Creating..." : "Create"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
