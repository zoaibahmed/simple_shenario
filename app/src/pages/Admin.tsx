import AdminProductCatalog from "@/components/admin/AdminProductCatalog";
import AdminProductEditor from "./AdminProductEditor";
import {useAdminConfirm} from "@/components/admin/useAdminConfirm";
import AdminStoreOperations from "./AdminStoreOperations";
import AdminReturns from "./AdminReturns";
import AdminOperationsWorkload from "./AdminOperationsWorkload";
import AdminOrders from "./AdminOrders";
import {Link} from "react-router";
import * as Popover from "@radix-ui/react-popover";
import { useAuth } from "@/context/AuthContext";
import { canOpenAdminPage } from "@/lib/adminAccess";
import { api as sharedApi } from "@/lib/api";
import { AdminNotice } from "@/components/admin/AdminUI";
import {
  Bell,
  CreditCard,
  Menu,
  Search,
  X,
  LogOut,
  ArrowUpRight,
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
import "./AdminRefinements.css";
import "./AdminOverview.css";
import "./AdminWorkspace.css";
import ManagementPanel from "./ManagementPanel";
import { useState, useEffect, lazy } from "react";
const EditorialAdmin = lazy(() => import("./EditorialAdmin"));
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
  "Returns & refunds": ShoppingBag,
  Customers: Users,
  Promotions: Tag,
  "Contact enquiries": Mail,
  "Live chat": MessagesSquare,
  Newsletter: Mail,
  Reviews: MessagesSquare,
  "Customer media": Image,
  "Before & After": Image,
  Announcements: FileText,
  "Editorial content": FileText,
  Shipping: Truck,
  "Payment methods": CreditCard,
  "Checkout settings": ShoppingBag,
  "System settings": Settings,
  "Staff & permissions": Shield,
  "Audit logs": FileText,
};
const navigationGroups = [
  { title: 'Overview', pages: ['Overview', 'Reports'] },
  { title: 'Commerce', pages: ['Orders', 'Products', 'Inventory', 'Returns & refunds', 'Customers', 'Promotions'] },
  { title: 'Customer care', pages: ['Contact enquiries', 'Live chat', 'Newsletter'] },
  { title: 'Content', pages: ['Reviews', 'Customer media', 'Before & After', 'Announcements', 'Editorial content'] },
  { title: 'Store operations', pages: ['Shipping', 'Payment methods', 'Checkout settings', 'System settings', 'Staff & permissions', 'Audit logs'] },
]
const pageTitle = (page: string) => page === 'Overview' ? 'Dashboard' : page === 'Reports' ? 'Analytics' : page

function NavigationIcon({ label }: { label: string }) {
  const Icon = navigationIcons[label] || Settings;
  return <Icon size={16} strokeWidth={1.7} />;
}
export default function Admin() {
  const {confirm:askConfirm,dialog}=useAdminConfirm();
  const auth = useAuth(),
    user = auth.user,
    token = sessionStorage.getItem("shenerio-session") || "";
  const staffName = user?.name || user?.email || "", staffRole = user?.role || "";
  const [navigationSearch, setNavigationSearch] = useState(""),
    [priorities,setPriorities] = useState<Record<string,number> | null>(null),
    [prioritiesOpen,setPrioritiesOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [navOpen, setNavOpen] = useState(false),
    [products, setProducts] = useState<Product[]>([]),
    [inventoryLocations,setInventoryLocations] = useState<{id:string;name:string}[] | null>(null),
    [productPage, setProductPage] = useState(1),
    [productTotal, setProductTotal] = useState(0),
    [lowStockThreshold,setLowStockThreshold] = useState(5),
    [productLoading,setProductLoading]=useState(true),
    [productQuery, setProductQuery] = useState(""),
    [sort, setSort] = useState("name"),
    [productStatus, setProductStatus] = useState(""),
    [stockFilter, setStockFilter] = useState(""),
    [productRefresh, setProductRefresh] = useState(0),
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
  useEffect(() => {
    const controller = new AbortController();
    void sharedApi<Record<string,number>>('/admin/overview', 'GET', undefined, {}, controller.signal).then(setPriorities).catch(error => {if (!controller.signal.aborted) setError(error.message);});
    return () => controller.abort();
  }, [token]);
  useEffect(()=>{
    if(!["Products","Inventory"].includes(page))return;
    const controller=new AbortController(),timer=setTimeout(()=>{
      setProductLoading(true);
      void sharedApi<{items:Product[];total:number;lowStockThreshold?:number;locations?:{id:string;name:string}[]}>("/admin/products?"+new URLSearchParams({page:String(productPage),q:productQuery,sort,status:productStatus,stock:stockFilter,view:page === "Inventory" ? "inventory" : ""}),"GET",undefined,{},controller.signal).then(value=>{setProducts(value.items);setInventoryLocations(value.locations ?? null);setProductTotal(value.total);setLowStockThreshold(value.lowStockThreshold??5);setError('');}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setProductLoading(false);});
    },180);
    return()=>{clearTimeout(timer);controller.abort();};
  },[page,productPage,productQuery,sort,productStatus,stockFilter,productRefresh]);
  async function removeProduct(product: Product) {
    if (busy || !await askConfirm({title: 'Delete ' + product.name + '?', description: 'Remove this product from the catalogue and storefront. Past order records are retained. Reserved stock must be resolved first.', confirmLabel: 'Delete product', destructive: true})) return;
    setBusy(true); setError(''); setMessage('');
    try {await sharedApi('/admin/products/' + product._id, 'DELETE'); setProductPage(1); setProductLoading(true); setProductRefresh(value => value + 1); setMessage('Product deleted. Past order records have been preserved.');}
    catch (error) {setError((error as Error).message);}
    finally {setBusy(false);}
  }
  const priorityItems = [
    ['pendingOrders','Pending orders','Orders'],
    ['enquiries','Open enquiries','Contact enquiries'],
    ['pendingContent','Content awaiting review','Customer media'],
  ].filter(([, ,destination]) => canOpenAdminPage(staffRole,destination));
  const noticeTotal = priorityItems.reduce((count,[key]) => count + (priorities?.[key] || 0),0);
  return (
    <div
      className="admin-shell"
      data-collapsed={collapsed}
      data-page={page}
      data-navigation-open={navOpen}
    >
      {dialog}
      <header className="adm-topbar">
        <div>
          <strong className="adm-brand">SHENERIO</strong>
          <p>London <span aria-hidden="true">/</span> Administration</p>
        </div>
        <Link className="adm-storefront-link" aria-label="View storefront (opens in a new tab)" to="/" target="_blank" rel="noopener noreferrer"><span>View storefront</span><ArrowUpRight size={16}/></Link>
        {token && (
          <div className="adm-staff-profile">
            <Popover.Root open={prioritiesOpen} onOpenChange={setPrioritiesOpen}>
              <Popover.Trigger asChild>
                <button aria-label={`View operational priorities, ${noticeTotal} items`} title="Operational priorities">
                  <Bell size={17} />{noticeTotal > 0 && <span aria-hidden="true">{noticeTotal}</span>}
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content align="end" sideOffset={10} className="adm-priority-popover" aria-label="Operational priorities">
                  <h2>Operational priorities</h2>
                  {priorities && priorityItems.length ? priorityItems.map(([key, label, destination]) => (
                    <button key={key} type="button" onClick={() => {setPrioritiesOpen(false);setPage(destination);}}>
                      <span>{label}</span><strong>{priorities[key] || 0}</strong><ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  )) : <p>Current priorities are unavailable.</p>}
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
            <span className="adm-profile-avatar" aria-hidden="true">{(/local development|review only/i.test(staffName) ? 'Store owner' : staffName).split(/\s+/).slice(0,2).map(part => part[0]).join('').toUpperCase()}</span>
            <div className="adm-profile-identity" title={staffName}>
              <strong>{/local development|review only/i.test(staffName) ? 'Store owner' : staffName}</strong>
              <small>{staffRole === 'SUPER_ADMIN' ? 'Owner' : staffRole.toLowerCase().replaceAll("_", " ")}</small>
            </div>
          </div>
        )}
        {token && (
          <button
            className="adm-collapse-control"
            aria-controls="admin-navigation"
            aria-expanded={!collapsed}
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
          <button className="adm-signout" aria-label="Sign out"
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
            <LogOut size={15}/> <span>Sign out</span>
          </button>
        )}
      </header>
      <>
        <button
          className="admin-menu-toggle"
          type="button"
          aria-expanded={navOpen}
          aria-controls="admin-navigation"
          onClick={() => setNavOpen(value => !value)}
        >
          {navOpen ? <X size={18} /> : <Menu size={18} />} {navOpen ? 'Close navigation' : 'Menu'} <span>{pageTitle(page)}</span>
        </button>
        <nav
          id="admin-navigation"
          className="admin-nav"
          aria-label="Management pages"
          data-open={navOpen}
          onKeyDown={event => {
            if (event.key === 'Escape' && navOpen) {
              setNavOpen(false);
              document.querySelector<HTMLButtonElement>('.admin-menu-toggle')?.focus();
            }
          }}
        >
          <label className="adm-navigation-search"><Search size={15} aria-hidden="true" />
            <input className="adm-nav-search" aria-label="Find a management page" placeholder="Find a page" value={navigationSearch} onChange={event => setNavigationSearch(event.target.value)} />
          </label>
          {navigationGroups.map(group => {
            const visible = group.pages.filter(label => canOpenAdminPage(staffRole,label) &&
              (label + ' ' + pageTitle(label)).toLowerCase().includes(navigationSearch.trim().toLowerCase()));
            if (!visible.length) return null;
            return <div className="adm-nav-group" key={group.title}>
              <h2>{group.title}</h2>
              {visible.map(label => <button type="button" key={label} title={pageTitle(label)}
                aria-label={pageTitle(label)} aria-current={page === label ? 'page' : undefined}
                aria-pressed={page === label} onClick={() => {setPage(label);setMessage('');setNavigationSearch('');}}>
                <NavigationIcon label={label} /><span className="adm-nav-label">{pageTitle(label)}</span>
              </button>)}
            </div>;
          })}
        </nav>
        <main>
          <div className="adm-page-header">
            <div>
              <p className="adm-breadcrumb">{navigationGroups.find(group => group.pages.includes(page))?.title ?? 'Commerce'}</p>
              <h1 tabIndex={-1}>{pageTitle(page)}</h1>
            </div>

          </div>
          {error && <AdminNotice error>{error}</AdminNotice>}
          {message && <AdminNotice>{message}</AdminNotice>}
          {page === "Editorial content" ? <EditorialAdmin/> : page === "Orders" ? <AdminOrders /> : page === "Returns & refunds" ? <AdminReturns /> : page === "System settings" ? <AdminStoreOperations /> : page === "Shipping" ? <AdminStoreOperations key="delivery" initial="delivery" standalone /> : page === "Payment methods" ? <AdminStoreOperations key="payment" initial="payment" standalone /> : page === "Checkout settings" ? <AdminStoreOperations key="checkout" initial="checkout" standalone /> : page === "Reports" ? (
            <><AdminOperationsWorkload/><AdminDashboard token={token} navigate={setPage} analytics /></>
          ) : page === "Staff & permissions" ? (
            <StaffPanel token={token} />
          ) : ![
              "Overview",
              "Products",
              "Inventory",
              "Edit product",
              "Add product",
            ].includes(page) ? (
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
                    "Audit logs": "audit_logs",
                  } as Record<string, string>
                )[page]
              }
            />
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
            "Editorial content",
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
            <AdminProductEditor key={editing?._id || 'new-product'} product={editing} onCancel={() => {setEditing(null); setPage('Products');}} onComplete={message => {setEditing(null); setProductQuery(''); setProductStatus(''); setStockFilter(''); setProductPage(1); setProductLoading(true); setPage('Products'); setMessage(message); setError('');}}/>
          ) : (
            <AdminProductCatalog locations={inventoryLocations} lowStockThreshold={lowStockThreshold} inventory={page === 'Inventory'} products={products} total={productTotal} page={productPage} loading={productLoading} busy={busy} query={productQuery} sort={sort} status={productStatus} stock={stockFilter}
              onQuery={value => {setProductQuery(value);setProductPage(1);setProductLoading(true);}} onSort={value => {setSort(value);setProductPage(1);setProductLoading(true);}}
              onStatus={value => {setProductStatus(value);setProductPage(1);setProductLoading(true);}} onStock={value => {setStockFilter(value);setProductPage(1);setProductLoading(true);}} onPage={value => {setProductPage(value);setProductLoading(true);}}
              onAdd={() => {setEditing(null);setMessage('');setError('');setPage('Add product');}} onEdit={product => {setMessage('');setError('');setEditing(product);setPage('Edit product');}} onDelete={product => void removeProduct(product)} onRefresh={() => {setProductLoading(true);setProductRefresh(value => value + 1);}}/>

          )}
        </main>
      </>
    </div>
  );
}
