import AdminProductEditor from "./AdminProductEditor";
import {useAdminConfirm} from "@/components/admin/useAdminConfirm";
import AdminCheckoutSettings from "./AdminCheckoutSettings";
import {StatusBadge,AdminPagination,AdminSkeleton,AdminEmptyState} from "@/components/admin/AdminUI";
import AdminOrders from "./AdminOrders";
import {Link} from "react-router";
import { useAuth } from "@/context/AuthContext";
import { canOpenAdminPage } from "@/lib/adminAccess";
import { api as sharedApi } from "@/lib/api";
import {
  Bell,
  Trash2,
  LayoutDashboard,
  ChartNoAxesCombined,
  Package,
  Boxes,
  ShoppingBag,
  Users,
  Tag,
  MessagesSquare,
  Mail,
  Image,
  Settings,
  Shield,
  Truck,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import AdminDashboard from "./AdminDashboard";
import StaffPanel from "./StaffPanel";
import "./Admin.css";
import ManagementPanel from "./ManagementPanel";
import { useState, useEffect } from "react";
type Product = {
  _id: string;
  name: string;
  sku: string;
  slug: string;
  pricePence: number;
  stock: number;
  reserved?: number;
  status: string;
  image?: string;
  description?: string;
};
const navigationIcons: Record<string, typeof Package> = {
  Overview: LayoutDashboard,
  Reports: ChartNoAxesCombined,
  Products: Package,
  Inventory: Boxes,
  Orders: ShoppingBag,
  Customers: Users,
  Promotions: Tag,
  "Contact enquiries": Mail,
  "Live chat": MessagesSquare,
  Newsletter: Mail,
  Reviews: MessagesSquare,
  "Customer media": Image,
  "Before & After": Image,
  Announcements: FileText,
  Shipping: Truck,
  "System settings": Settings,
  "Staff & permissions": Shield,
  "Audit logs": FileText,
};
function NavigationIcon({ label }: { label: string }) {
  const Icon = navigationIcons[label] || Settings;
  return <Icon size={16} strokeWidth={1.7} />;
}
export default function Admin() {
  const {confirm:askConfirm,dialog}=useAdminConfirm();
  const auth = useAuth(),
    user = auth.user,
    token = sessionStorage.getItem("shenerio-session") || "";
  const [staffName, setStaffName] = useState(user?.name || user?.email || ""),
    [navigationSearch, setNavigationSearch] = useState(""),
    [notices, setNotices] = useState(0),
    [collapsed, setCollapsed] = useState(false),
    [staffRole, setStaffRole] = useState(user?.role || ""),
    [navOpen, setNavOpen] = useState(false),
    [products, setProducts] = useState<Product[]>([]),
    [history, setHistory] = useState<
      | {
          delta: number;
          reason?: string;
          createdAt: string;
          actorName: string;
        }[]
      | null
    >(null),
    [productPage, setProductPage] = useState(1),
    [productTotal, setProductTotal] = useState(0),
    [productLoading,setProductLoading]=useState(true),
    [productQuery, setProductQuery] = useState(""),
    [sort, setSort] = useState("name"),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [page, setCurrentPage] = useState(() => {
      const saved =
        sessionStorage.getItem("shenerio-admin-page:" + user?._id) ||
        "Overview";
      return canOpenAdminPage(user?.role || "", saved) ? saved : "Overview";
    }),
    [busy, setBusy] = useState(false),
    [editing, setEditing] = useState<Product | null>(null);
  function setPage(next:string){
    if(!canOpenAdminPage(user?.role||'', ['Add product','Edit product'].includes(next)?'Products':next))return;
    setCurrentPage(next);setNavOpen(false);
    sessionStorage.setItem('shenerio-admin-page:'+user?._id,next);
    requestAnimationFrame(()=>{const heading=document.querySelector<HTMLElement>('.admin-shell main h1');heading?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});});
  }
  async function api<
    T = { items: Product[]; total: number; [key: string]: unknown },
  >(path: string, method = "GET", body?: unknown, auth = token) {
    return sharedApi<T>(path, method, body, {
      Authorization: "Bearer " + auth,
    });
  }
  async function load(auth = token, requestedPage = productPage) {
    const profile = user!;
    const [items, stats] = await Promise.all([
      ["ADMIN", "SUPER_ADMIN", "STORE_MANAGER"].includes(profile.role)
        ? api("/admin/products?" + new URLSearchParams({page: String(requestedPage), q: productQuery, sort}), "GET", undefined, auth)
        : Promise.resolve({ items: [], total: 0 }),
      api("/admin/overview", "GET", undefined, auth),
    ]);
    setProducts(items.items);
    setProductTotal(items.total || 0);
    setStaffRole(profile.role);
    setStaffName(profile.name || profile.email);
    setNotices(
      Number(stats.enquiries || 0) +
        Number(stats.pendingContent || 0) +
        Number(stats.pendingOrders || 0),
    );
  }
  useEffect(() => {
    let active = true;
    void Promise.all([
      ["ADMIN", "SUPER_ADMIN", "STORE_MANAGER"].includes(user?.role || "")
        ? sharedApi<{ items: Product[]; total: number }>(
            "/admin/products?page=1",
          )
        : Promise.resolve({ items: [], total: 0 }),
      sharedApi<Record<string, number>>("/admin/overview"),
    ])
      .then(([items, stats]) => {
        if (active) {
          setProducts(items.items);
          setProductTotal(items.total);
          setNotices(
            Number(stats.enquiries || 0) +
              Number(stats.pendingContent || 0) +
              Number(stats.pendingOrders || 0),
          );
        }
      })
      .catch((e) => {
        if (active && e.name !== "AbortError") setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [token, user?.role]);
  useEffect(()=>{
    if(!["Products","Inventory"].includes(page))return;
    const controller=new AbortController(),timer=setTimeout(()=>{
      setProductLoading(true);
      void sharedApi<{items:Product[];total:number}>("/admin/products?"+new URLSearchParams({page:String(productPage),q:productQuery,sort}),"GET",undefined,{},controller.signal).then(value=>{setProducts(value.items);setProductTotal(value.total);setError('');}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setProductLoading(false);});
    },180);
    return()=>{clearTimeout(timer);controller.abort();};
  },[page,productPage,productQuery,sort]);
  async function removeProduct(product: Product) {
    if (busy || !await askConfirm({title: 'Delete ' + product.name + '?', description: 'Remove this product from the catalogue and storefront. Past order records are retained. Reserved stock must be resolved first.', confirmLabel: 'Delete product', destructive: true})) return;
    setBusy(true); setError(''); setMessage('');
    try {await api('/admin/products/' + product._id, 'DELETE'); await load(); setMessage('Product deleted. Past order records have been preserved.');}
    catch (error) {setError((error as Error).message);}
    finally {setBusy(false);}
  }
  return (
    <div
      className="admin-shell"
      data-collapsed={collapsed}
      data-page={page}
    >
      {dialog}
      <header className="adm-topbar">
        <div>
          <strong className="adm-brand"><span>S</span> SHENERIO</strong>
          <p>Store administration</p>
        </div>
        <Link className="adm-storefront-link" to="/" target="_blank" rel="noopener noreferrer">View storefront ↗</Link>
        {token && (
          <div className="adm-staff-profile">
            <button
              aria-label={"View operational priorities, " + notices + " items"}
              title="Operational priorities"
              onClick={() =>
                setPage(
                  staffRole === "CONTENT_MANAGER"
                    ? "Customer media"
                    : staffRole === "CUSTOMER_SUPPORT"
                      ? "Contact enquiries"
                      : "Overview",
                )
              }
            >
              <Bell size={17} />
              {notices > 0 && <span aria-hidden="true">{notices}</span>}
            </button>
            <div>
              <strong>{staffName}</strong>
              <small>{staffRole.toLowerCase().replaceAll("_", " ")}</small>
            </div>
          </div>
        )}
        {token && (
          <button
            className="adm-collapse-control"
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
        )}
        {token && (
          <button
            onClick={async () => {
              window.dispatchEvent(new Event("shenerio:staff-signout"));
              try {
                await auth.signOut();
                setProducts([]);
                setPage("Overview");
                setError("");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            Sign out
          </button>
        )}
      </header>
      {error && (
        <p role="alert" style={{ padding: 16, background: "#fce9e8" }}>
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}

      <>
        <button
          className="admin-menu-toggle"
          type="button"
          aria-expanded={navOpen}
          aria-controls="admin-navigation"
          onClick={() => setNavOpen((value) => !value)}
        >
          Menu / {page}
        </button>
        <nav
          id="admin-navigation"
          className="admin-nav"
          data-open={navOpen}
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginBlock: 28,
          }}
        >
          <input
            className="adm-nav-search"
            aria-label="Find a management page"
            placeholder="Find a page…"
            value={navigationSearch}
            onChange={(e) => setNavigationSearch(e.target.value)}
          />
          {[
            "Overview",
            "Commerce",
            "Products",
            "Inventory",
            "Orders",
            "Customers",
            "Promotions",
            "Customer engagement",
            "Contact enquiries",
            "Live chat",
            "Newsletter",
            "Content",
            "Reviews",
            "Customer media",
            "Before & After",
            "Announcements",
            "Management",
            "Reports",
            "Shipping",
            "System settings",
            "Staff & permissions",
            "Audit logs",
          ]
            .filter((label) => {
              if (staffRole === "SUPER_ADMIN") return true;
              if (staffRole === "ADMIN") return label !== "Staff & permissions";
              const scope: Record<string, string[]> = {
                STORE_MANAGER: [
                  "Overview",
                  "Commerce",
                  "Products",
                  "Inventory",
                  "Orders",
                  "Customers",
                  "Promotions",
                  "Customer engagement",
                  "Contact enquiries",
                  "Live chat",
                  "Newsletter",
                  "Content",
                  "Reviews",
                  "Customer media",
                  "Before & After",
                  "Announcements",
                  "Management",
                  "Reports",
                  "Shipping",
                ],
                ORDER_MANAGER: [
                  "Overview",
                  "Commerce",
                  "Orders",
                  "Management",
                  "Reports",
                ],
                CONTENT_MANAGER: [
                  "Overview",
                  "Content",
                  "Reviews",
                  "Customer media",
                  "Before & After",
                  "Announcements",
                ],
                CUSTOMER_SUPPORT: [
                  "Overview",
                  "Customer engagement",
                  "Customers",
                  "Contact enquiries",
                  "Live chat",
                ],
              };
              return scope[staffRole]?.includes(label);
            })
            .filter(
              (label) =>
                !navigationSearch ||
                label.toLowerCase().includes(navigationSearch.toLowerCase()),
            )
            .map((label) =>
              [
                "Commerce",
                "Customer engagement",
                "Content",
                "Management",
              ].includes(label) ? (
                <h2 key={label}>{label}</h2>
              ) : (
                <button
                  key={label}
                  aria-label={
                    label === "Overview"
                      ? "Dashboard"
                      : label === "Reports"
                        ? "Analytics"
                        : label
                  }
                  title={label}
                  aria-pressed={page === label}
                  onClick={() => {
                    sessionStorage.setItem(
                      "shenerio-admin-page:" + user?._id,
                      label,
                    );
                    setPage(label);
                    setNavOpen(false);
                    setMessage("");
                  }}
                  style={{
                    padding: "12px 20px",
                    borderRadius: 10,
                    background: page === label ? "#302b27" : "white",
                    color: page === label ? "white" : "inherit",
                  }}
                >
                  <NavigationIcon label={label} />
                  <span className="adm-nav-label">
                    {label === "Overview"
                      ? "Dashboard"
                      : label === "Reports"
                        ? "Analytics"
                        : label}
                  </span>
                </button>
              ),
            )}
        </nav>
        <main>
          <div className="adm-page-header">
            <div>
              <p className="adm-breadcrumb">
                Workspace / {page === "Overview" ? "Dashboard" : page}
              </p>
              <h1 tabIndex={-1}>
                {page === "Reports"
                  ? "Analytics"
                  : page === "Overview"
                    ? "Dashboard"
                    : page}
              </h1>
            </div>
            <span className="adm-workspace-badge">Private development</span>
          </div>
          {page === "Orders" ? <AdminOrders /> : page === "Reports" ? (
            <AdminDashboard token={token} navigate={setPage} analytics />
          ) : page === "Staff & permissions" ? (
            <StaffPanel token={token} />
          ) : ![
              "Overview",
              "Products",
              "Inventory",
              "Edit product",
              "Add product",
            ].includes(page) ? (
            <>
            {page==="System settings" && <AdminCheckoutSettings/>}
            <ManagementPanel
              key={page}
              token={token}
              kind={
                (
                  {
                    Orders: "orders",
                    Customers: "users",
                    Promotions: "promotions",
                    "Contact enquiries": "enquiries",
                    "Live chat": "conversations",
                    Newsletter: "subscribers",
                    Reviews: "reviews",
                    "Customer media": "media",
                    "Before & After": "comparisons",
                    Announcements: "announcements",
                    Shipping: "shipping",
                    "System settings": "settings",
                    "Audit logs": "audit_logs",
                  } as Record<string, string>
                )[page]
              }
            />
            </>
          ) : page === "Overview" ? (
            ["ADMIN", "SUPER_ADMIN", "STORE_MANAGER", "ORDER_MANAGER"].includes(
              staffRole,
            ) ? (
              <AdminDashboard token={token} navigate={setPage} />
            ) : (
              <section className="adm-panel">
                <div className="adm-panel-heading">
                  <div>
                    <h2>Your team workspace</h2>
                    <p>
                      Open a management page to review customer activity in your
                      assigned area.
                    </p>
                  </div>
                </div>
                <div className="adm-quick">
                  {(staffRole === "CONTENT_MANAGER"
                    ? [
                        "Reviews",
                        "Customer media",
                        "Before & After",
                        "Announcements",
                      ]
                    : ["Contact enquiries", "Live chat", "Customers"]
                  ).map((label) => (
                    <button key={label} onClick={() => setPage(label)}>
                      {label}
                    </button>
                  ))}
                </div>
              </section>
            )
          ) : page === "Edit product" || page === "Add product" ? (
            <AdminProductEditor key={editing?._id || 'new-product'} product={editing} onCancel={() => {setEditing(null); setPage('Products');}} onComplete={message => {setEditing(null); setProductQuery(''); setProductPage(1); setProductLoading(true); setPage('Products'); setMessage(message); setError('');}}/>
          ) : (
            <>
              <p style={{ marginBottom: 20 }}>
                Manage product details, photographs and availability in one place.
              </p>
              <button
                onClick={() => {
                  setEditing(null); setMessage(""); setError("");
                  setPage("Add product");
                }}
                style={{
                  padding: 12,
                  background: "#f0e5df",
                  borderRadius: 8,
                }}
              >
                Add product
              </button>
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  flexWrap: "wrap",
                  marginTop: 20,
                }}
              >
                <input
                  aria-label="Search products"
                  placeholder="Search name or SKU"
                  value={productQuery}
                  onChange={(e) => {setProductQuery(e.target.value);setProductPage(1);setProductLoading(true);}}
                  style={{
                    padding: 12,
                    border: "1px solid #ddd",
                    borderRadius: 8,
                  }}
                />
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="name">Name A-Z</option>
                  <option value="stock">Lowest stock first</option>
                </select>
              </div>
              <>
                {history && page === "Inventory" && (
                  <section className="adm-panel">
                    <div className="adm-panel-heading">
                      <h3>Recent stock movements</h3>
                      <button onClick={() => setHistory(null)}>
                        Close history
                      </button>
                    </div>
                    {history.length ? (
                      history.map((item, i) => (
                        <div key={i} className="adm-stat-row">
                          <span>
                            {new Date(item.createdAt).toLocaleString("en-GB")} ·{" "}
                            {item.reason || "Stock operation"} ·{" "}
                            {item.actorName}
                          </span>
                          <strong>
                            {item.delta > 0 ? "+" : ""}
                            {item.delta}
                          </strong>
                        </div>
                      ))
                    ) : (
                      <p className="adm-definition">
                        No adjustments have been recorded for this product.
                      </p>
                    )}
                  </section>
                )}
              </>
              <p className="admin-table-hint">
                Swipe the table to see prices, stock and actions.
              </p>
              {productLoading && <AdminSkeleton label="Loading products"/>}
              {!productLoading && !products.length && <AdminEmptyState title={productQuery?"No products match your search":"No products yet"} description={productQuery?"Try another name or SKU.":"Add your first product to begin. New products start as drafts with zero stock."}/>}
              <div
                hidden={productLoading || !products.length}
                tabIndex={0}
                role="region"
                aria-label="Product table"
                style={{ overflowX: "auto", marginTop: 20 }}
              >
                <table
                  style={{
                    width: "100%",
                    textAlign: "left",
                    borderCollapse: "collapse",
                  }}
                >
                  <thead>
                    <tr>
                      {[
                        "Product",
                        "SKU",
                        "Price",
                        "Stock",
                        "Status",
                        "Actions",
                      ].map((label) => (
                        <th
                          key={label}
                          style={{
                            padding: 12,
                            borderBottom: "1px solid #ddd",
                          }}
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {products
                      .filter((product) =>
                        (product.name + " " + product.sku)
                          .toLowerCase()
                          .includes(productQuery.toLowerCase()),
                      )
                      .sort((a, b) =>
                        sort === "stock"
                          ? a.stock - b.stock
                          : a.name.localeCompare(b.name),
                      )
                      .map((product) => (
                        <tr key={product._id}>
                          <td style={{ padding: 12 }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 12,
                              }}
                            >
                              {product.image && (
                                <img
                                  src={product.image}
                                  alt=""
                                  style={{
                                    width: 42,
                                    height: 50,
                                    objectFit: "cover",
                                    borderRadius: 8,
                                  }}
                                />
                              )}
                              <span>{product.name}</span>
                            </div>
                          </td>
                          <td>{product.sku}</td>
                          <td>£{(product.pricePence / 100).toFixed(2)}</td>
                          <td>
                            {page === "Inventory"
                              ? `${product.stock} on hand / ${product.reserved || 0} reserved / ${product.stock - (product.reserved || 0)} available`
                              : product.stock}
                          </td>
                          <td>
                            <StatusBadge value={product.status}/>
                          </td>
                          <td>
                            <button
                              onClick={() => {
                                              setMessage(""); setError(""); setEditing(product);
                                setPage("Edit product");
                              }}
                            >
                              Edit
                            </button>
                            {page === 'Products' && <button disabled={busy} className="adm-product-table-delete" aria-label={'Delete ' + product.name} onClick={() => void removeProduct(product)}><Trash2 size={14}/>Delete</button>}
                            {page === "Inventory" && (
                              <form
                                onSubmit={async (event) => {
                                  event.preventDefault();
                                  const form = new FormData(
                                    event.currentTarget,
                                  );
                                  if(!await askConfirm({title:"Apply this inventory adjustment?",description:"Stock availability will change. Confirm the quantity and reason before continuing.",confirmLabel:"Apply adjustment"}))return;
                                  setBusy(true);
                                  try {
                                    await api(
                                      "/admin/products/" +
                                        product._id +
                                        "/stock",
                                      "POST",
                                      {
                                        delta: Number(form.get("delta")),
                                        reason: String(
                                          form.get("reason") ||
                                            "Manual adjustment",
                                        ),
                                      },
                                    );
                                    await load();
                                    setMessage("Stock adjusted.");
                                  } catch (e) {
                                    setError((e as Error).message);
                                  } finally {setBusy(false);}
                                }}
                              >
                                <input
                                  name="delta"
                                  type="number"
                                  aria-label={
                                    "Stock adjustment for " + product.name
                                  }
                                  required
                                  style={{
                                    width: 80,
                                    border: "1px solid #ccc",
                                    margin: 8,
                                  }}
                                />
                                <input
                                  name="reason"
                                  aria-label={
                                    "Adjustment reason for " + product.name
                                  }
                                  required
                                  placeholder="Reason for adjustment"
                                  style={{ width: 180, padding: 8 }}
                                />
                                <button disabled={busy}>Adjust stock</button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      setHistory(
                                        await api<NonNullable<typeof history>>(
                                          "/admin/inventory-history/" +
                                            product._id,
                                        ),
                                      );
                                    } catch (e) {
                                      setError((e as Error).message);
                                    }
                                  }}
                                >
                                  History
                                </button>
                              </form>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {!products.length && (
                  <p style={{ padding: 24 }}>
                    No products yet. Add your first product to begin.
                  </p>
                )}
              </div>
              <AdminPagination page={productPage} total={productTotal} onPage={value=>{setProductPage(value);setProductLoading(true);}}/>
            </>
          )}
        </main>
      </>
    </div>
  );
}
