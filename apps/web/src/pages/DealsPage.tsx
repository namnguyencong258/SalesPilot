import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { DataTable } from "../components/DataTable";
import { EmptyState } from "../components/EmptyState";
import { Modal } from "../components/Modal";
import { useToast } from "../components/ToastProvider";
import {
  createDeal,
  createDealActivity,
  deleteDeal,
  fetchDealActivities,
  fetchDeals,
  fetchContacts,
  fetchLeads,
  updateDeal,
} from "../features/crm/crm.api";
import { crmQueryKeys } from "../features/crm/crm.query-keys";
import { createDealSchema } from "../features/crm/crm.validators";
import { getErrorMessage } from "../lib/errors";
import type { Deal, DealActivity } from "../types/crm";

export function DealsPage() {
  const location = useLocation();
  const state = (location.state as { leadId?: string; openCreate?: boolean } | null) ?? null;
  const initialLeadId = state?.leadId ?? "";
  const initialOpenCreate = Boolean(state?.openCreate);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(initialOpenCreate);
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [leadId, setLeadId] = useState(initialLeadId);
  const [contactId, setContactId] = useState("");
  const [formError, setFormError] = useState("");
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [editStage, setEditStage] = useState<Deal["stage"]>("new");
  const [activityDeal, setActivityDeal] = useState<Deal | null>(null);
  const [activityType, setActivityType] = useState("note");
  const [activityNote, setActivityNote] = useState("");
  const queryClient = useQueryClient();
  const toast = useToast();

  const dealsQuery = useQuery({
    queryKey: crmQueryKeys.deals(page, q, stage),
    queryFn: () => fetchDeals({ page, limit: 10, q, stage, sortBy: "createdAt", sortOrder: "desc" }),
  });

  const leadsForLinkingQuery = useQuery({
    queryKey: crmQueryKeys.leads(1, "", "qualified"),
    queryFn: () => fetchLeads({ page: 1, limit: 100, status: "qualified", sortBy: "createdAt", sortOrder: "desc" }),
  });

  const contactsForLinkingQuery = useQuery({
    queryKey: crmQueryKeys.contacts(1, ""),
    queryFn: () => fetchContacts({ page: 1, limit: 100, sortBy: "createdAt", sortOrder: "desc" }),
  });

  const activitiesQuery = useQuery({
    queryKey: crmQueryKeys.dealActivities(activityDeal?.id ?? ""),
    queryFn: () => fetchDealActivities(activityDeal!.id),
    enabled: Boolean(activityDeal),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createDeal({
        name,
        value: Number(value),
        stage: "new",
        leadId: leadId || undefined,
        contactId: contactId || undefined,
      }),
    onSuccess: () => {
      setIsCreateOpen(false);
      setFormError("");
      setName("");
      setValue("");
      setLeadId("");
      setContactId("");
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.dealsList() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.summary() });
      toast.showSuccess("Deal created");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to create deal")),
  });

  const editMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { stage?: "new" | "qualified" | "proposal" | "won" | "lost" };
    }) => updateDeal(id, payload),
    onSuccess: () => {
      setEditingDeal(null);
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.dealsList() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.summary() });
      toast.showSuccess("Deal updated");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to update deal")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDeal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.dealsList() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.summary() });
      toast.showSuccess("Deal deleted");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to delete deal")),
  });

  const createActivityMutation = useMutation({
    mutationFn: () =>
      createDealActivity(activityDeal!.id, {
        type: activityType,
        note: activityNote || undefined,
      }),
    onSuccess: () => {
      setActivityType("note");
      setActivityNote("");
      queryClient.invalidateQueries({
        queryKey: crmQueryKeys.dealActivities(activityDeal!.id),
      });
      toast.showSuccess("Activity added");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to add activity")),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white"
          onClick={() => {
            setLeadId("");
            setContactId("");
            setIsCreateOpen(true);
          }}
          type="button"
        >
          New deal
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search deals..."
          value={q}
        />
        <select
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          onChange={(event) => setStage(event.target.value)}
          value={stage}
        >
          <option value="">All stages</option>
          <option value="new">New</option>
          <option value="qualified">Qualified</option>
          <option value="proposal">Proposal</option>
          <option value="won">Won</option>
          <option value="lost">Lost</option>
        </select>
      </div>
      {dealsQuery.isError ? (
        <p className="text-sm text-red-600">Failed to load deals.</p>
      ) : (
        <DataTable<Deal>
        columns={[
          { key: "name", header: "Name", render: (item) => item.name },
          { key: "value", header: "Value", render: (item) => `$${Number(item.value).toLocaleString()}` },
          { key: "stage", header: "Stage", render: (item) => item.stage },
          {
            key: "createdAt",
            header: "Created",
            render: (item) => new Date(item.createdAt).toLocaleDateString(),
          },
          {
            key: "closeDate",
            header: "Close date",
            render: (item) =>
              item.closeDate ? new Date(item.closeDate).toLocaleDateString() : "-",
          },
          {
            key: "actions",
            header: "Actions",
            render: (item) => (
              <div className="space-x-2">
                <button
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                  onClick={() => {
                    setEditingDeal(item);
                    setEditStage(item.stage);
                  }}
                  type="button"
                >
                  Edit
                </button>
                <button
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                  onClick={() => setActivityDeal(item)}
                  type="button"
                >
                  Timeline
                </button>
                <button
                  className="rounded border border-red-300 px-2 py-1 text-xs text-red-700"
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    if (window.confirm("Delete this deal?")) {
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
        items={dealsQuery.data?.items ?? []}
        isLoading={dealsQuery.isLoading}
        emptyMessage="No deals found for the current filters."
        rowKey={(item) => item.id}
        onNext={() => setPage((prev) => prev + 1)}
        onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
        page={page}
        title="Deals"
        totalPages={dealsQuery.data?.meta.totalPages ?? 1}
      />
      )}
      {!dealsQuery.isLoading && !dealsQuery.isError && (dealsQuery.data?.items?.length ?? 0) === 0 && (
        <EmptyState
          description="Create your first deal or adjust search filters."
          title="No deals yet"
        />
      )}
      <Modal onClose={() => setEditingDeal(null)} open={Boolean(editingDeal)} title="Edit Deal Stage">
        <p className="rounded-md border border-slate-200 bg-slate-50 p-2 text-xs text-slate-600">
          Stage logic: transitions can only move forward, and closing as won/lost requires at least
          one timeline activity.
        </p>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Stage</span>
          <select
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setEditStage(event.target.value as Deal["stage"])}
            value={editStage}
          >
            <option value="new">New</option>
            <option value="qualified">Qualified</option>
            <option value="proposal">Proposal</option>
            <option value="won">Won</option>
            <option value="lost">Lost</option>
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <button className="rounded border border-slate-300 px-3 py-1.5 text-sm" onClick={() => setEditingDeal(null)} type="button">
            Cancel
          </button>
          <button
            className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
            disabled={!editingDeal || editMutation.isPending}
            onClick={() =>
              editingDeal &&
              editMutation.mutate({ id: editingDeal.id, payload: { stage: editStage } })
            }
            type="button"
          >
            {editMutation.isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </Modal>
      <Modal onClose={() => setIsCreateOpen(false)} open={isCreateOpen} title="Create Deal">
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Lead (qualified)</span>
          <select
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setLeadId(event.target.value)}
            value={leadId}
          >
            <option value="">No linked lead</option>
            {(leadsForLinkingQuery.data?.items ?? []).map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.fullName} ({lead.email ?? "no-email"})
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Contact</span>
          <select
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setContactId(event.target.value)}
            value={contactId}
          >
            <option value="">No linked contact</option>
            {(contactsForLinkingQuery.data?.items ?? []).map((contact) => (
              <option key={contact.id} value={contact.id}>
                {contact.fullName} ({contact.email ?? "no-email"})
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Deal name</span>
          <input className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" onChange={(event) => setName(event.target.value)} value={name} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Value</span>
          <input className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" onChange={(event) => setValue(event.target.value)} type="number" value={value} />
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
              const parsed = createDealSchema.safeParse({ name, value });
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
      <Modal
        onClose={() => {
          setActivityDeal(null);
          setActivityType("note");
          setActivityNote("");
        }}
        open={Boolean(activityDeal)}
        title={activityDeal ? `Deal Timeline - ${activityDeal.name}` : "Deal Timeline"}
      >
        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="text-sm text-slate-700">Activity type</span>
            <input
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              onChange={(event) => setActivityType(event.target.value)}
              value={activityType}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-slate-700">Note</span>
            <textarea
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              onChange={(event) => setActivityNote(event.target.value)}
              rows={3}
              value={activityNote}
            />
          </label>
          <div className="flex justify-end">
            <button
              className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
              disabled={createActivityMutation.isPending || !activityType.trim()}
              onClick={() => createActivityMutation.mutate()}
              type="button"
            >
              {createActivityMutation.isPending ? "Adding..." : "Add activity"}
            </button>
          </div>
        </div>
        <div className="border-t border-slate-200 pt-3">
          <h4 className="mb-2 text-sm font-semibold text-slate-800">Recent Activities</h4>
          {activitiesQuery.isLoading ? (
            <p className="text-sm text-slate-500">Loading timeline...</p>
          ) : activitiesQuery.isError ? (
            <p className="text-sm text-red-600">Failed to load timeline.</p>
          ) : (activitiesQuery.data?.length ?? 0) === 0 ? (
            <p className="text-sm text-slate-500">No activities yet.</p>
          ) : (
            <ul className="space-y-2">
              {(activitiesQuery.data as DealActivity[]).map((activity) => (
                <li className="rounded-md border border-slate-200 p-2" key={activity.id}>
                  <p className="text-sm font-medium text-slate-800">{activity.type}</p>
                  <p className="text-sm text-slate-600">{activity.note || "-"}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(activity.createdAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </div>
  );
}
