import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DataTable } from "../components/DataTable";
import { EmptyState } from "../components/EmptyState";
import { Modal } from "../components/Modal";
import { useToast } from "../components/ToastProvider";
import {
  createContact,
  deleteContact,
  fetchContacts,
  fetchLeads,
  updateContact,
} from "../features/crm/crm.api";
import { crmQueryKeys } from "../features/crm/crm.query-keys";
import { createContactSchema } from "../features/crm/crm.validators";
import { getErrorMessage } from "../lib/errors";
import type { Contact } from "../types/crm";

export function ContactsPage() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [leadId, setLeadId] = useState("");
  const [formError, setFormError] = useState("");
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const queryClient = useQueryClient();
  const toast = useToast();

  const contactsQuery = useQuery({
    queryKey: crmQueryKeys.contacts(page, q),
    queryFn: () => fetchContacts({ page, limit: 10, q, sortBy: "createdAt", sortOrder: "desc" }),
  });

  const leadsQuery = useQuery({
    queryKey: crmQueryKeys.leads(1, "", ""),
    queryFn: () => fetchLeads({ page: 1, limit: 100, sortBy: "createdAt", sortOrder: "desc" }),
  });

  const createMutation = useMutation({
    mutationFn: () => createContact({ fullName, email, title, leadId: leadId || undefined }),
    onSuccess: () => {
      setIsCreateOpen(false);
      setFormError("");
      setFullName("");
      setEmail("");
      setTitle("");
      setLeadId("");
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.contactsList() });
      toast.showSuccess("Contact created");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to create contact")),
  });

  const editMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { title?: string } }) =>
      updateContact(id, payload),
    onSuccess: () => {
      setEditingContact(null);
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.contactsList() });
      toast.showSuccess("Contact updated");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to update contact")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteContact(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.contactsList() });
      toast.showSuccess("Contact deleted");
    },
    onError: (error) => toast.showError(getErrorMessage(error, "Failed to delete contact")),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white"
          onClick={() => setIsCreateOpen(true)}
          type="button"
        >
          New contact
        </button>
      </div>
      <input
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        onChange={(event) => setQ(event.target.value)}
        placeholder="Search contacts..."
        value={q}
      />
      {contactsQuery.isError ? (
        <p className="text-sm text-red-600">Failed to load contacts.</p>
      ) : (
        <DataTable<Contact>
        columns={[
          { key: "name", header: "Name", render: (item) => item.fullName },
          {
            key: "lead",
            header: "Lead",
            render: (item) => {
              const lead = (leadsQuery.data?.items ?? []).find((l) => l.id === item.leadId);
              return lead ? lead.fullName : "-";
            },
          },
          { key: "email", header: "Email", render: (item) => item.email ?? "-" },
          { key: "title", header: "Title", render: (item) => item.title ?? "-" },
          {
            key: "createdAt",
            header: "Created",
            render: (item) => new Date(item.createdAt).toLocaleDateString(),
          },
          {
            key: "actions",
            header: "Actions",
            render: (item) => (
              <div className="space-x-2">
                <button
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                  onClick={() => {
                    setEditingContact(item);
                    setEditTitle(item.title ?? "");
                  }}
                  type="button"
                >
                  Edit
                </button>
                <button
                  className="rounded border border-red-300 px-2 py-1 text-xs text-red-700"
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    if (window.confirm("Delete this contact?")) {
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
        items={contactsQuery.data?.items ?? []}
        isLoading={contactsQuery.isLoading}
        emptyMessage="No contacts found for the current filters."
        rowKey={(item) => item.id}
        onNext={() => setPage((prev) => prev + 1)}
        onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
        page={page}
        title="Contacts"
        totalPages={contactsQuery.data?.meta.totalPages ?? 1}
      />
      )}
      {!contactsQuery.isLoading &&
        !contactsQuery.isError &&
        (contactsQuery.data?.items?.length ?? 0) === 0 && (
          <EmptyState
            description="Create your first contact or adjust search filters."
            title="No contacts yet"
          />
        )}
      <Modal onClose={() => setEditingContact(null)} open={Boolean(editingContact)} title="Edit Contact">
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Title</span>
          <input
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setEditTitle(event.target.value)}
            value={editTitle}
          />
        </label>
        <div className="flex justify-end gap-2">
          <button className="rounded border border-slate-300 px-3 py-1.5 text-sm" onClick={() => setEditingContact(null)} type="button">
            Cancel
          </button>
          <button
            className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
            disabled={!editingContact || editMutation.isPending}
            onClick={() =>
              editingContact &&
              editMutation.mutate({ id: editingContact.id, payload: { title: editTitle } })
            }
            type="button"
          >
            {editMutation.isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </Modal>
      <Modal onClose={() => setIsCreateOpen(false)} open={isCreateOpen} title="Create Contact">
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Full name</span>
          <input className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" onChange={(event) => setFullName(event.target.value)} value={fullName} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Email</span>
          <input className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" onChange={(event) => setEmail(event.target.value)} value={email} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Title</span>
          <input className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" onChange={(event) => setTitle(event.target.value)} value={title} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-700">Related lead</span>
          <select
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            onChange={(event) => setLeadId(event.target.value)}
            value={leadId}
          >
            <option value="">No linked lead</option>
            {(leadsQuery.data?.items ?? []).map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.fullName} ({lead.email ?? "no-email"})
              </option>
            ))}
          </select>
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
              const parsed = createContactSchema.safeParse({ fullName, email, title });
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
