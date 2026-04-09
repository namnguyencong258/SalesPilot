import type { ReactNode } from "react";

type Column<T> = {
  key: string;
  header: string;
  render: (item: T) => ReactNode;
};

type Props<T> = {
  title: string;
  items: T[];
  columns: Column<T>[];
  rowKey: (item: T) => string;
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
  isLoading?: boolean;
  emptyMessage?: string;
};

export function DataTable<T>({
  title,
  items,
  columns,
  rowKey,
  page,
  totalPages,
  onPrev,
  onNext,
  isLoading = false,
  emptyMessage = "No data found.",
}: Props<T>) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-200 bg-slate-50/70 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      </header>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {columns.map((column) => (
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide" key={column.key}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td className="px-5 py-10 text-sm text-slate-500" colSpan={columns.length}>
                  Loading data...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td className="px-5 py-10 text-sm text-slate-500" colSpan={columns.length}>
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr className="border-t border-slate-100 transition hover:bg-slate-50/80" key={rowKey(item)}>
                  {columns.map((column) => (
                    <td className="px-5 py-3.5 text-slate-700" key={column.key}>
                      {column.render(item)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <footer className="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-5 py-3">
        <p className="text-sm text-slate-600">
          Page {page} of {Math.max(totalPages, 1)}
        </p>
        <div className="space-x-2">
          <button
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={page <= 1}
            onClick={onPrev}
            type="button"
          >
            Previous
          </button>
          <button
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={page >= totalPages}
            onClick={onNext}
            type="button"
          >
            Next
          </button>
        </div>
      </footer>
    </section>
  );
}
