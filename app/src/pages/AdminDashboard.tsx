import {canOpenAdminPage} from "@/lib/adminAccess";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  ArrowUpRight,
  RefreshCw,
  ShoppingBag,
  Users,
  Package,
  MessageSquare,
  Image as ImageIcon,
  TrendingUp,
  Activity,
} from "lucide-react";
import { api } from "@/lib/api";
import "./AdminDashboard.css";
type Data = {
  verifiedRefundPence: number;
  productionOrders: number;
  cancellationRate: number | null;
  orderFrequency: number | null;
  dataset?: string;
  salesPence: number;
  paidOrders: number;
  aovPence: number | null;
  previous: { sales: number; orders: number };
  daily: { _id: string; sales: number; orders: number }[];
  orderDaily: { _id:string;orders:number }[];
  productSales: { _id: string; name: string; sales: number; units: number }[];
  statuses: { _id: string; count: number }[];
  sandboxOrders: number;
  registrations: number;
  activeCustomers: number;
  repeatCustomers: number;
  subscribers: number;
  operations: Record<string, number>;
  support: {
    resolutionMs: number | null;
    new: number;
    resolved: number;
    firstResponseMs: number | null;
    sampledResponses: number;
  };
  moderation: Record<string, number | null>;
  inventory: { movements: number; units: number };
  activity: { _id: string; action: string; kind?: string; createdAt: string }[];
  funnel: { reason: string };
  range: { timeZone: string };
};
const money = (value: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(
    value / 100,
  );
export function AdminEmpty({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="adm-empty">
      <Activity size={24} strokeWidth={1.3} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function AdminMetric({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: typeof Activity;
}) {
  return (
    <article className="adm-metric">
      <div>
        <span>{label}</span>
        <Icon size={18} />
      </div>
      <strong>{value}</strong>
      <p>{description}</p>
    </article>
  );
}
export default function AdminDashboard({
  token,
  navigate,
  analytics = false,
}: {
  token: string;
  navigate: (page: string) => void;
  analytics?: boolean;
}) {
  const { user } = useAuth();
  const [data, setData] = useState<Data | null>(null),
    [period, setPeriod] = useState("30"),
    [rangeQuery, setRangeQuery] = useState("days=30"),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [refresh, setRefresh] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [chart, setChart] = useState("sales"),
    [telemetry, setTelemetry] = useState<{
      security: { _id: number; count: number }[];
      database: string;
      items: {
        _id: { route: string; method: string };
        requests: number;
        errors: number;
        meanMs: number;
        maxMs: number;
      }[];
      backgroundJobs: { failed: number; awaitingProvider: number };
    } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void api<Data>(
      "/admin/analytics?" + rangeQuery,
      "GET",
      undefined,
      { Authorization: "Bearer " + token },
      controller.signal,
    )
      .then((result) => {
        setData(result);
        setError("");
        setLoading(false);
      })
      .catch((e) => {
        if (!controller.signal.aborted && e.name !== "AbortError") {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [token, rangeQuery, refresh]);
  useEffect(() => {
    if (!analytics || !["ADMIN", "SUPER_ADMIN"].includes(user?.role || ""))
      return;
    let active = true;
    void api<typeof telemetry>("/admin/telemetry", "GET", undefined, {
      Authorization: "Bearer " + token,
    })
      .then((value) => {
        if (active) setTelemetry(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [analytics, token, refresh, user?.role]);
  function exportData() {
    if (!data) return;
    const csv =
      "Date,Confirmed merchandise sales GBP,Paid orders\n" +
      data.daily
        .map(
          (row) => `${row._id},${(row.sales / 100).toFixed(2)},${row.orders}`,
        )
        .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" })),
      a = document.createElement("a");
    a.href = url;
    a.download = "shenerio-confirmed-sales.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const operations = [
    ["fulfilment", "Production fulfilment", "Orders", ShoppingBag],
    ["lowStock", "Low-stock products", "Inventory", Package],
    ["enquiries", "Open enquiries", "Contact enquiries", MessageSquare],
    ["unreadChats", "Unread conversations", "Live chat", MessageSquare],
    ["pendingContent", "Awaiting content review", "Customer media", ImageIcon],
  ] as const;
  return (
    <div className="adm-dashboard">
      <div className="adm-intro">
        <div>
          <p className="adm-eyebrow">Store performance</p>
          <h2>
            {analytics
              ? "Understand your store."
              : "Your store at a glance."}
          </h2>
          <p>
            {analytics
              ? "Explore verified business activity and operational health."
              : "Performance, priorities and the next useful action."}
          </p>
        </div>
        <div className="adm-date-controls">
          <select
            aria-label="Analytics period"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              if (e.target.value !== "custom") {
                setLoading(true);
                setRangeQuery("days=" + e.target.value);
              }
            }}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="custom">Custom dates</option>
          </select>
          {period === "custom" && (
            <>
              <input
                aria-label="Start date"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <input
                aria-label="End date"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
              <button
                disabled={!from || !to}
                onClick={() => {
                  if (to < from) {
                    setError(
                      "The end date must be on or after the start date.",
                    );
                    return;
                  }
                  setLoading(true);
                  setRangeQuery("from=" + from + "&to=" + to);
                  setRefresh((value) => value + 1);
                }}
              >
                Apply dates
              </button>
            </>
          )}
          <button
            aria-label="Refresh dashboard"
            onClick={() => {
              setLoading(true);
              setRefresh((n) => n + 1);
            }}
          >
            <RefreshCw size={16} />
          </button>
          {analytics && <button onClick={exportData}>Export sales</button>}
        </div>
      </div>
      <div className="adm-context">
        <span className="adm-dot" />
        {data?.dataset === "isolated-test"
          ? "Isolated QA workspace · synthetic fixtures"
          : "Development workspace"}{" "}
        <span>
          Sandbox orders are excluded from confirmed revenue. Reporting dates
          use Europe/London.
        </span>
      </div>
      {error && (
        <div role="alert" className="adm-error">
          {error}
        </div>
      )}
      {loading && (
        <div role="status" className="adm-skeleton">
          Loading current business data…
        </div>
      )}
      {data && !error && (
        <>
          <div className="adm-kpis">
            <AdminMetric
              label="Confirmed net sales"
              value={money(data.salesPence)}
              description="Paid merchandise, less discounts and verified refunds; shipping excluded."
              icon={TrendingUp}
            />
            <AdminMetric
              label="Orders placed"
              value={data.productionOrders}
              description={`${data.paidOrders} paid · ${data.sandboxOrders} sandbox orders shown separately`}
              icon={ShoppingBag}
            />
            <AdminMetric
              label="Average order value"
              value={data.aovPence === null ? "—" : money(data.aovPence)}
              description="Net merchandise sales ÷ confirmed paid orders"
              icon={Activity}
            />
            <AdminMetric
              label="Purchasing customers"
              value={data.activeCustomers}
              description={`${data.registrations} new customer registrations in this period`}
              icon={Users}
            />
            <AdminMetric label="Awaiting fulfilment" value={data.operations.fulfilment||0} description="Production orders requiring the next fulfilment step" icon={ShoppingBag}/>
            <AdminMetric label="Low-stock products" value={data.operations.lowStock||0} description="Published products below the configured stock threshold" icon={Package}/>
          </div>
          <div className="adm-primary-grid">
            <section className="adm-panel adm-sales">
              <div className="adm-panel-heading">
                <div>
                  <h3>Sales performance</h3>
                  <p>Verified sales, with sandbox transactions excluded.</p>
                </div>
                <div
                  className="adm-segment"
                  role="group"
                  aria-label="Sales chart metric"
                >
                  {["sales", "orders"].map((type) => (
                    <button
                      key={type}
                      aria-pressed={chart === type}
                      onClick={() => setChart(type)}
                    >
                      {type === "sales" ? "Net sales" : "Order volume"}
                    </button>
                  ))}
                </div>
              </div>
              {(chart==="sales"?data.daily:data.orderDaily||[]).length ? (
                <div
                  className="adm-chart"
                  role="img"
                  aria-label="Confirmed sales trend; detailed data available in Analytics export"
                >
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={chart==="sales"?data.daily:data.orderDaily}>
                      <CartesianGrid vertical={false} stroke="#eee8e2" />
                      <XAxis
                        dataKey="_id"
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) =>
                          chart === "sales" ? "£" + v / 100 : String(v)
                        }
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(v) =>
                          chart === "sales" ? money(Number(v)) : String(v)
                        }
                      />
                      <Area
                        type="monotone"
                        dataKey={chart}
                        stroke="#765c51"
                        fill="#eee1d8"
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <AdminEmpty
                  title={chart==="sales"?"No confirmed sales yet":"No production orders yet"}
                  description={chart==="sales"?"Verified paid orders will populate this chart. Sandbox transactions never populate revenue.":"Order volume uses actual production orders in the selected period."}
                />
              )}
              <div className="adm-panel-foot">
                <span>
                  Previous period: {money(data.previous.sales)} /{" "}
                  {data.previous.orders} paid orders
                </span>
                <button onClick={() => navigate("Reports")}>
                  Explore analytics <ArrowUpRight size={14} />
                </button>
              </div>
            </section>
            <section className="adm-panel">
              <div className="adm-panel-heading">
                <div>
                  <h3>Needs your attention</h3>
                  <p>Useful priorities across the store.</p>
                </div>
              </div>
              <div className="adm-operations">
                {operations.filter(([, ,page])=>canOpenAdminPage(user?.role||'',page)).map(([key, label, page, Icon]) => (
                  <button key={key} onClick={() => navigate(page)}>
                    <span className="adm-operation-icon">
                      <Icon size={17} />
                    </span>
                    <span>{label}</span>
                    <strong>{data.operations[key] || 0}</strong>
                    <ArrowUpRight size={15} />
                  </button>
                ))}
              </div>
            </section>
          </div>
          <div className="adm-secondary-grid">
            <section className="adm-panel">
              <div className="adm-panel-heading">
                <div>
                  <h3>Quick actions</h3>
                  <p>Make the next step simple.</p>
                </div>
              </div>
              <div className="adm-quick">
                {[
                  ["Add product", "Add product"],
                  ["Update stock", "Inventory"],
                  ["View orders", "Orders"],
                  ["Manage enquiries", "Contact enquiries"],
                  ["Review media", "Customer media"],
                  ["Create promotion", "Promotions"],
                ].filter(([,page])=>canOpenAdminPage(user?.role||'',page==='Add product'?'Products':page)).map(([label, page]) => (
                  <button key={label} onClick={() => navigate(page)}>
                    {label}
                    <ArrowUpRight size={15} />
                  </button>
                ))}
              </div>
            </section>
            <section className="adm-panel">
              <div className="adm-panel-heading">
                <div>
                  <h3>Recent activity</h3>
                  <p>Recorded operational events.</p>
                </div>
              </div>
              {data.activity.length ? (
                <ol className="adm-activity">
                  {data.activity.slice(0, 5).map((item) => (
                    <li key={item._id}>
                      <span className="adm-dot" />
                      <div>
                        <strong>
                          {item.action.replaceAll("_", " ")}
                          {item.kind ? " · " + item.kind : ""}
                        </strong>
                        <time dateTime={item.createdAt}>
                          {new Date(item.createdAt).toLocaleString("en-GB", {
                            timeZone: "Europe/London",
                          })}
                        </time>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <AdminEmpty
                  title="A quiet workspace"
                  description="Recorded changes will appear here as your team manages the store."
                />
              )}
            </section>
          </div>
          <div className="adm-secondary-grid"><section className="adm-panel"><div className="adm-panel-heading"><h3>Product performance</h3><p>Verified paid merchandise, before order-level adjustments.</p></div>{data.productSales.length?<ResponsiveContainer width="100%" height={230}><BarChart data={data.productSales}><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis tickFormatter={value=>"£"+Number(value)/100}/><Tooltip formatter={value=>money(Number(value))}/><Bar dataKey="sales" fill="#b69d82" isAnimationActive={false}/></BarChart></ResponsiveContainer>:<AdminEmpty title="No paid product sales yet" description="Product comparisons appear when verified sales are recorded."/>}</section><section className="adm-panel"><div className="adm-panel-heading"><h3>Order distribution</h3><p>Production fulfilment status · sandbox excluded.</p></div>{data.statuses.length?<div className="adm-distribution">{data.statuses.map(row=><div key={row._id}><span>{row._id}<strong>{row.count}</strong></span><i style={{width:(100*row.count/Math.max(1,data.productionOrders))+"%"}}/></div>)}</div>:<AdminEmpty title="No production orders yet" description="The distribution will reflect genuine order records."/>}</section></div>
          {analytics && (
            <>
              <div className="adm-kpis">
                <AdminMetric
                  label="Newsletter growth"
                  value={data.subscribers}
                  description="Current subscribers created during the selected period"
                  icon={Users}
                />
                <AdminMetric
                  label="Repeat purchasers"
                  value={data.repeatCustomers}
                  description="Customers with two or more verified paid orders in this period"
                  icon={ShoppingBag}
                />
                <AdminMetric
                  label="First support reply"
                  value={
                    data.support.firstResponseMs === null
                      ? "—"
                      : Math.round(data.support.firstResponseMs / 60000) +
                        " min"
                  }
                  description={`${data.support.sampledResponses} conversations with a recorded staff reply`}
                  icon={MessageSquare}
                />
                <AdminMetric
                  label="Inventory movements"
                  value={data.inventory.movements}
                  description={`${data.inventory.units} net units adjusted in the selected period`}
                  icon={Package}
                />
              </div>
              <section className="adm-panel">
                <div className="adm-panel-heading">
                  <h3>Content and customer care</h3>
                </div>
                <div className="adm-detail-grid">
                  {Object.entries(data.moderation).map(([key, value]) => (
                    <div className="adm-stat-row" key={key}>
                      <span>
                        {key === "averageMs"
                          ? "Average moderation time"
                          : key.replace(/([A-Z])/g, " $1")}
                      </span>
                      <strong>
                        {value === null
                          ? "Not measurable"
                          : key === "averageMs"
                            ? Math.round(value / 60000) + " min"
                            : value}
                      </strong>
                    </div>
                  ))}
                  <div className="adm-stat-row">
                    <span>Cancellation rate (production)</span>
                    <strong>
                      {data.cancellationRate === null
                        ? "Not measurable"
                        : (data.cancellationRate * 100).toFixed(1) + "%"}
                    </strong>
                  </div>
                  <div className="adm-stat-row">
                    <span>Paid orders per purchasing customer</span>
                    <strong>
                      {data.orderFrequency === null
                        ? "Not measurable"
                        : data.orderFrequency.toFixed(2)}
                    </strong>
                  </div>
                  <div className="adm-stat-row">
                    <span>Verified refunds (order cohort)</span>
                    <strong>{money(data.verifiedRefundPence)}</strong>
                  </div>
                  <div className="adm-stat-row">
                    <span>Average enquiry resolution</span>
                    <strong>
                      {data.support.resolutionMs === null
                        ? "Not measurable"
                        : Math.round(data.support.resolutionMs / 60000) +
                          " min"}
                    </strong>
                  </div>
                  <div className="adm-stat-row">
                    <span>Enquiries resolved</span>
                    <strong>
                      {data.support.resolved} / {data.support.new}
                    </strong>
                  </div>
                </div>
              </section>
              <section className="adm-panel">
                <div className="adm-panel-heading">
                  <h3>Shopping journey measurement</h3>
                </div>
                <p className="adm-definition">{data.funnel.reason}</p>
              </section>
              {telemetry && (
                <section className="adm-panel">
                  <div className="adm-panel-heading">
                    <div>
                      <h3>Application health</h3>
                      <p>
                        Restricted technical monitoring · last 24 hours ·
                        aggregated data retained for 30 days
                      </p>
                    </div>
                    <span className="adm-health">
                      Database {telemetry.database}
                    </span>
                  </div>
                  <p className="adm-definition">
                    Access denials (401/403):{" "}
                    {telemetry.security?.reduce(
                      (sum, row) => sum + row.count,
                      0,
                    ) || 0}
                    . Email jobs awaiting a provider:{" "}
                    {telemetry.backgroundJobs.awaitingProvider}. Recorded failed
                    jobs: {telemetry.backgroundJobs.failed}. No active worker is
                    implied.
                  </p>
                  <div className="adm-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Endpoint</th>
                          <th>Requests</th>
                          <th>Server errors</th>
                          <th>Mean latency</th>
                          <th>Maximum latency</th>
                        </tr>
                      </thead>
                      <tbody>
                        {telemetry.items.map((row) => (
                          <tr key={row._id.method + row._id.route}>
                            <td>
                              {row._id.method} {row._id.route}
                            </td>
                            <td>{row.requests}</td>
                            <td>{row.errors}</td>
                            <td>{row.meanMs} ms</td>
                            <td>{row.maxMs} ms</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
