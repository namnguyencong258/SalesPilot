import { useQuery } from "@tanstack/react-query";
import { LoadingCard } from "../components/LoadingCard";
import { fetchSummary } from "../features/crm/crm.api";
import { crmQueryKeys } from "../features/crm/crm.query-keys";

export function DashboardPage() {
  const summaryQuery = useQuery({
    queryKey: crmQueryKeys.summary(),
    queryFn: fetchSummary,
  });

  if (summaryQuery.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <LoadingCard label="Loading leads..." />
        <LoadingCard label="Loading deals..." />
        <LoadingCard label="Loading won deals..." />
        <LoadingCard label="Loading win rate..." />
      </div>
    );
  }
  if (summaryQuery.isError || !summaryQuery.data) {
    return <p className="text-sm text-red-600">Failed to load dashboard data.</p>;
  }

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

  const cards = [
    {
      label: "Leads",
      value: summaryQuery.data.leads,
      helper: "Potential customers currently in pipeline",
    },
    {
      label: "Deals",
      value: summaryQuery.data.deals,
      helper: "All active opportunities across stages",
    },
    {
      label: "Won Deals",
      value: summaryQuery.data.wonDeals,
      helper: "Closed successfully in your current dataset",
    },
    {
      label: "Win Rate",
      value: `${summaryQuery.data.winRate}%`,
      helper: "Won deals divided by total deals",
    },
    {
      label: "Overdue Follow-ups",
      value: summaryQuery.data.overdueFollowUps,
      helper: "Leads that need immediate sales action",
    },
    {
      label: "Stale Deals",
      value: summaryQuery.data.staleDeals,
      helper: "Active deals with no recent timeline activity",
    },
    {
      label: "Weighted Pipeline",
      value: formatCurrency(summaryQuery.data.weightedPipelineValue),
      helper: "Probability-adjusted expected pipeline value",
    },
    {
      label: "This Month Forecast",
      value: formatCurrency(summaryQuery.data.monthlyForecastValue),
      helper: "Expected value for deals closing this month",
    },
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Performance Overview</h2>
        <p className="mt-1 text-sm text-slate-600">
          Real-time snapshot of lead flow and deal conversion.
        </p>
      </section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <section
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            key={card.label}
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</h3>
            <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
            <p className="mt-2 text-xs text-slate-500">{card.helper}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
