import {useAdminConfirm} from "@/components/admin/useAdminConfirm";
import AdminMedia from "@/components/admin/AdminMedia";
import {AdminEmptyState,AdminPagination,AdminSkeleton,StatusBadge} from "@/components/admin/AdminUI";
import { useEffect, useState, type FormEvent } from "react";
import { apiBase, api } from "@/lib/api";
type Row = {
  _id: string;
  name?: string;
  email?: string;
  reference?: string;
  status?: string;
  messages?: { sender: string; text: string }[];
  [key: string]: unknown;
};
const contentKinds = [
  "promotions",
  "announcements",
  "shipping",
  "reviews",
  "media",
  "comparisons",
  "settings",
];
const fields: Record<string, [string, string, string][]> = {
  promotions: [
    ["name", "Promotion name", "text"],
    ["code", "Discount code", "text"],
    ["discountPercent", "Discount (%)", "number"],
    ["minimumPence", "Minimum spend (GBP)", "number"],
    ["startsAt", "Starts", "datetime-local"],
    ["endsAt", "Ends", "datetime-local"],
    ["text", "Popup message", "text"],
  ],
  announcements: [
    ["name", "Internal name", "text"],
    ["text", "Announcement", "text"],
    ["url", "Destination link", "text"],
    ["position", "Display order", "number"],
  ],
  shipping: [
    ["name", "Delivery service", "text"],
    ["countries", "Eligible country codes, separated by commas", "text"],
    ["amountPence", "Delivery charge (GBP)", "number"],
    ["minimumPence", "Free delivery threshold (GBP)", "number"],
  ],
  reviews: [
    ["name", "Customer attribution", "text"],
    ["text", "Customer words", "text"],
    ["productId", "Related product reference", "text"],
    ["consentRecord", "Consent reference", "text"],
    ["evidenceRecord", "Review evidence reference", "text"],
  ],
  media: [
    ["productId", "Related product (serum or cream)", "text"],
    ["name", "Customer attribution", "text"],
    ["image", "Photograph URL", "url"],
    ["video", "Video URL", "url"],
    ["caption", "Caption", "text"],
    ["consentRecord", "Consent reference", "text"],
    ["evidenceRecord", "Content evidence reference", "text"],
  ],
  comparisons: [
    ["productId", "Related product (serum or cream)", "text"],
    ["name", "Customer attribution", "text"],
    ["before", "Before photograph URL", "url"],
    ["after", "After photograph URL", "url"],
    ["caption", "Original routine context", "text"],
    ["consentRecord", "Consent reference", "text"],
    ["evidenceRecord", "Results evidence reference", "text"],
  ],
  settings: [
    ["name", "Setting name", "text"],
    ["text", "Setting value", "text"],
  ],
};
const managementColumns:Record<string,string[]>={
  users:['Customer','Email','Registered'],subscribers:['Email','Consent recorded','Subscription'],enquiries:['Customer','Subject','Received','Status'],audit_logs:['Action','Area','Recorded'],promotions:['Promotion','Code','Discount','Minimum spend','Status'],shipping:['Delivery service','Destinations','Delivery fee','Free delivery from','Status'],announcements:['Announcement','Destination','Display order','Status'],reviews:['Customer','Related product','Experience','Status'],settings:['Preference','Stored value','Status']
};
function managementCells(kind:string,row:Row):unknown[]{
  const price=(value:unknown)=>typeof value==='number'?'£'+(value/100).toFixed(2):'Not configured';
  if(kind==='users')return[row.name||'Customer',row.email,row.createdAt];
  if(kind==='subscribers')return[row.email,row.consentAt,row.status];
  if(kind==='enquiries')return[row.name,row.subject,row.createdAt,row.status];
  if(kind==='audit_logs')return[row.action,row.kind||'Store',row.createdAt];
  if(kind==='promotions')return[row.name,row.code,typeof row.discountPercent==='number'?row.discountPercent+'%':price(row.amountPence),price(row.minimumPence),row.status];
  if(kind==='shipping')return[row.name,row.countries,price(row.amountPence),typeof row.minimumPence==='number'&&row.minimumPence>0?price(row.minimumPence):'No free delivery rule',row.status];
  if(kind==='announcements')return[row.text||row.name,row.url||'Not linked',row.position??'Not set',row.status];
  if(kind==='reviews')return[row.name,row.productId,String(row.text||'').slice(0,120),row.status];
  if(kind==='settings')return[row.name,row.text,row.status];
  return[row.name||row.reference||'Record',row.productId||'—',row.status];
}
export default function ManagementPanel({
  kind,
  token,
}: {
  kind: string;
  token: string;
}) {
  const [rows, setRows] = useState<Row[]>([]),
    [page, setPage] = useState(1),
    [total, setTotal] = useState(0),
    [unfilteredTotal,setUnfilteredTotal]=useState(0),
    [query, setQuery] = useState(""),
    [statusFilter, setStatusFilter] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(true),
    [selected, setSelected] = useState<Row | null>(null),
    [editing, setEditing] = useState(false),
    [previews, setPreviews] = useState<
      { key: string; url: string; video: boolean }[]
    >([]),
    [reply, setReply] = useState("");
  const {confirm:askConfirm,dialog}=useAdminConfirm();
  const headers = { Authorization: "Bearer " + token },
    canCreate = contentKinds.includes(kind);
  async function load() {
    setBusy(true);
    try {
      const value = await api<{ items: Row[]; total: number; unfilteredTotal:number }>(
        "/admin/manage/" + kind + "?" + new URLSearchParams({page:String(page),q:query,status:statusFilter}),
        "GET",
        undefined,
        headers,
      );
      setRows(value.items);
      setTotal(value.total);
      setUnfilteredTotal(value.unfilteredTotal);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer=setTimeout(()=>{setBusy(true);
    void api<{ items: Row[]; total: number; unfilteredTotal:number }>(
      "/admin/manage/" + kind + "?" + new URLSearchParams({page:String(page),q:query,status:statusFilter}),
      "GET",
      undefined,
      { Authorization: "Bearer " + token },
      controller.signal,
    )
      .then((value) => {
        if (active) {
          setRows(value.items);
          setTotal(value.total);
      setUnfilteredTotal(value.unfilteredTotal);
          setError("");
          setSelected(null);
          setEditing(false);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      }).finally(()=>{if(active)setBusy(false);});
    },180);
    return () => {active=false;clearTimeout(timer);controller.abort();};
  }, [kind, page, token, query, statusFilter]);
  useEffect(() => {
    if (kind !== "conversations") return;
    let active = true,
      signingOut = false;
    const controller = new AbortController(),
      headers = { Authorization: "Bearer " + token };
    const poll = () => {
      if (!active) return;
      void api(
        "/admin/chat/presence",
        "POST",
        { online: true },
        headers,
        controller.signal,
      ).catch(() => {});
      void api<{ items: Row[]; total: number; unfilteredTotal:number }>(
        "/admin/manage/conversations?" + new URLSearchParams({page:String(page),q:query,status:statusFilter}),
        "GET",
        undefined,
        headers,
        controller.signal,
      )
        .then((value) => {
          if (active) {
            setRows(value.items);
            setTotal(value.total);
      setUnfilteredTotal(value.unfilteredTotal);
            setSelected((current) =>
              current
                ? value.items.find((item) => item._id === current._id) ||
                  current
                : null,
            );
          }
        })
        .catch(() => {});
    };
    const timer = setInterval(poll, 5000);
    const stop = () => {
      active = false;
      signingOut = true;
      clearInterval(timer);
      controller.abort();
    };
    window.addEventListener("shenerio:staff-signout", stop);
    poll();
    return () => {
      active = false;
      clearInterval(timer);
      controller.abort();
      window.removeEventListener("shenerio:staff-signout", stop);
      if (!signingOut)
        void api(
          "/admin/chat/presence",
          "POST",
          { online: false },
          headers,
        ).catch(() => {});
    };
  }, [kind, page, token, query, statusFilter]);
  useEffect(() => {
    if (!selected || !["media", "comparisons"].includes(kind)) return;
    let active = true;
    const urls: string[] = [];
    const entries = ["image", "video", "before", "after"].filter(
      (key) => typeof selected[key] === "string" && selected[key],
    );
    void Promise.all(
      entries.map(async (key) => {
        const source = String(selected[key]);
        if (
          new URL(source, apiBase).origin === new URL(apiBase).origin &&
          new URL(source, apiBase).pathname.startsWith(
            new URL(apiBase).pathname + "/customer-assets/",
          )
        ) {
          const response = await fetch(source + "/private", {
            headers: { Authorization: "Bearer " + token },
          });
          if (!response.ok) return null;
          const url = URL.createObjectURL(await response.blob());
          urls.push(url);
          return { key, url, video: key === "video" };
        }
        return { key, url: source, video: key === "video" };
      }),
    )
      .then((items) => {
        if (active)
          setPreviews(
            items.filter(
              (item): item is { key: string; url: string; video: boolean } =>
                Boolean(item),
            ),
          );
      })
      .catch(() => {});
    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selected, kind, token]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const form = new FormData(event.currentTarget),
        body: Record<string, unknown> = {};
      for (const [key, , type] of fields[kind] || []) {
        const value = form.get(key);
        if (value !== null && value !== "")
          body[key] =
            type === "number"
              ? key.endsWith("Pence")
                ? Math.round(Number(value) * 100)
                : Number(value)
              : type === "datetime-local"
                ? new Date(String(value)).toISOString()
                : String(value);
      }
      body.status = form.get("status");
      if (
        ["approved", "archived"].includes(String(body.status)) &&
        !await askConfirm({title:body.status==="approved"?"Publish reviewed content?":"Archive this content?",description:body.status==="approved"?"Confirm its facts, permissions and commercial terms are approved before publishing.":"This content will be removed from public display.",confirmLabel:body.status==="approved"?"Publish content":"Archive content"})
      )
        return;
      if (["reviews", "media", "comparisons"].includes(kind))
        body.claimsApproved = form.get("claimsApproved") === "on";
      await api(
        "/admin/manage/" + kind + (selected ? "/" + selected._id : ""),
        selected ? "PATCH" : "POST",
        body,
        headers,
      );
      setEditing(false);
      setSelected(null);
      setMessage("Changes saved.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const input = {
    width: "100%",
    padding: 12,
    border: "1px solid #d7cdc3",
    borderRadius: 8,
    marginBlock: "6px 18px",
  } as const;
  // Filtering and pagination share the same server query so matches in codes,
  // subjects and other searchable fields are not discarded on the client.
  const visible = rows;
  if(kind==="conversations")return <div className="adm-management">
    <div className="adm-section-intro"><p>Customer conversations, replies and context in one workspace.</p><span className="adm-badge">{rows.filter(row=>row.unread).length} unread on this page</span></div>
    {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    <label className="adm-search"><input aria-label="Search conversations" placeholder="Find a customer or conversation" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/></label>
    {!rows.length&&!busy?<AdminEmptyState title="No conversations yet" description="Messages from Customer Care will appear here. Replies are sent only by your team."/>:<div className="adm-support-inbox"><div className="adm-conversation-list" aria-label="Customer conversations">{visible.map(row=><button key={row._id} aria-pressed={selected?._id===row._id} onClick={()=>setSelected(row)}><div><strong>{row.name||'Customer'}</strong><p>{String(row.contact||row.email||'')}</p><small>{row.unread?'Unread messages':'Up to date'} · {row.status||'Open'}</small></div></button>)}</div><div className="adm-conversation-detail">{selected?<><div className="adm-record-heading"><div><h2>{selected.name||'Customer'}</h2><p>{String(selected.contact||'')}</p></div><StatusBadge value={selected.status}/></div><div className="adm-message-thread" role="log" aria-label="Conversation history">{selected.messages?.map((message,index)=><p className="adm-chat-bubble" data-sender={message.sender} key={index}><strong>{message.sender==='staff'?'Your team':'Customer'}</strong>{message.text}</p>)}</div><form onSubmit={async event=>{event.preventDefault();setBusy(true);try{await api('/admin/chat/'+selected._id+'/messages','POST',{message:reply},headers);setReply('');const refreshed=await api<{items:Row[];total:number}>('/admin/manage/conversations?'+new URLSearchParams({page:String(page),q:query}),'GET',undefined,headers);setRows(refreshed.items);setSelected(refreshed.items.find(row=>row._id===selected._id)||selected);setMessage('Reply sent.');setError('');}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}><label>Reply to customer<textarea required maxLength={2000} value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a considered, helpful reply…"/></label><button className="adm-button-primary" disabled={busy||!reply.trim()}>Send reply</button></form></>:<AdminEmptyState title="Select a conversation" description="Read a customer's message and respond from this workspace."/>}</div></div>}
    <AdminPagination page={page} total={total} onPage={setPage}/>
  </div>;
  return (
    <div className="adm-management" data-kind={kind}>
      {dialog}
      {kind === "subscribers" && (
        <button
          onClick={async () => {
            try {
              const response = await fetch(
                apiBase + "/admin/subscribers/export",
                { headers: { Authorization: "Bearer " + token } },
              );
              if (!response.ok)
                throw Error("Export is unavailable for this account");
              const url = URL.createObjectURL(await response.blob()),
                link = document.createElement("a");
              link.href = url;
              link.download = "shenerio-subscribers.csv";
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            } catch (e) {
              setError((e as Error).message);
            }
          }}
          style={{
            padding: 12,
            marginBottom: 15,
            border: "1px solid #ddd",
            borderRadius: 8,
          }}
        >
          Export subscribers CSV
        </button>
      )}
      <p style={{ marginBottom: 20 }}>
        {kind === "conversations"
          ? "Read customer enquiries and respond from one focused workspace."
          : kind === "comparisons"
            ? "Review both photographs, confirm consent and evidence, then choose whether to publish."
            : kind === "subscribers"
              ? "View subscription and consent records. Email campaign delivery is not configured."
              : kind === "orders"
                ? "Review purchases, payment state and fulfilment. Sandbox orders are clearly identified."
                : kind === "media"
                  ? "Review original customer photographs and films before publication."
                  : "Search, review and manage " +
                    kind.replaceAll("_", " ") +
                    "."}
      </p>
      {error && (
        <p role="alert" style={{ background: "#fce9e8", padding: 15 }}>
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {busy && !editing && <AdminSkeleton label="Loading records"/>}
      {editing ? (
        <form onSubmit={save} style={{ maxWidth: 650 }}>
          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              marginBlock: 20,
            }}
          >
            {previews.map((item) => (
              <figure key={item.key} style={{ width: 180 }}>
                {item.video ? (
                  <video
                    src={item.url}
                    controls
                    style={{ width: "100%", borderRadius: 12 }}
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={item.key + " submission preview"}
                    style={{
                      width: "100%",
                      height: 180,
                      objectFit: "cover",
                      borderRadius: 12,
                    }}
                  />
                )}
                <figcaption>{item.key}</figcaption>
              </figure>
            ))}
          </div>
          {(fields[kind] || []).map(([key, label, type]) => (
            <label key={key} style={{ display: "block" }}>
              {label}
              <input
                step={
                  type === "number"
                    ? key.endsWith("Pence")
                      ? "0.01"
                      : "1"
                    : undefined
                }
                min={type === "number" ? 0 : undefined}
                required={key==="name"||(kind==="shipping"&&["countries","amountPence"].includes(key))}
                name={key}
                type={type === 'url' ? 'text' : type}
                inputMode={type === 'url' ? 'url' : undefined}
                defaultValue={
                  typeof selected?.[key] === "string" ||
                  typeof selected?.[key] === "number"
                    ? (key.endsWith("Pence")
                        ? String(Number(selected[key]) / 100)
                        : type === "datetime-local"
                          ? new Date(
                              +new Date(String(selected[key])) -
                                new Date(
                                  String(selected[key]),
                                ).getTimezoneOffset() *
                                  60000,
                            ).toISOString()
                          : String(selected[key])
                      ).slice(0, type === "datetime-local" ? 16 : 10000)
                    : ""
                }
                style={input}
              />
            </label>
          ))}
          {["reviews", "media", "comparisons"].includes(kind) && (
            <label>
              <input
                name="claimsApproved"
                type="checkbox"
                defaultChecked={selected?.claimsApproved === true}
              />{" "}
              Evidence and claims reviewed; consent confirmed
            </label>
          )}
          <label style={{ display: "block" }}>
            Publication
            <select
              name="status"
              defaultValue={selected?.status || "draft"}
              style={input}
            >
              {["draft", "approved", "rejected", "archived"].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
          <button
            disabled={busy}
            style={{ padding: 12, background: "#f0e5df", borderRadius: 8 }}
          >
            Save changes
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            style={{ marginLeft: 20 }}
          >
            Cancel
          </button>
        </form>
      ) : (
        <>
          {canCreate && (
            <button
              onClick={() => {
                setSelected(null);
                setEditing(true);
              }}
              style={{ padding: 12, background: "#f0e5df", borderRadius: 8 }}
            >
              {({promotions:"Create promotion",shipping:"Add delivery service",announcements:"Add announcement",reviews:"Add reviewed experience",media:"Add customer media",comparisons:"Add comparison",settings:"Add preference"} as Record<string,string>)[kind]||"Add record"}
            </button>
          )}
          <select
            aria-label="Filter records by status"
            value={statusFilter}
            onChange={(e) => {setPage(1);setStatusFilter(e.target.value);setBusy(true);}}
            style={{
              padding: 12,
              border: "1px solid #ddd",
              borderRadius: 7,
              margin: 10,
            }}
          >
            <option value="">All statuses</option>
            {Array.from(
              new Set(rows.map((row) => row.status).filter(Boolean)),
            ).map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>{" "}
          <input
            aria-label="Search current page"
            placeholder="Search records…"
            value={query}
            onChange={(e) => {setPage(1);setQuery(e.target.value);setBusy(true);}}
            style={{ ...input, maxWidth: 320, marginLeft: 12 }}
          />
          {!busy && !error && !visible.length && <AdminEmptyState title={query||statusFilter?"No records match your filters":({users:"Your customer directory starts here",enquiries:"Your inbox is clear",conversations:"No conversations yet",subscribers:"No subscribers yet",reviews:"No reviews awaiting your attention",media:"Customer media will appear here",comparisons:"No before & after submissions",promotions:"Create your first promotion",announcements:"Your announcements, in one place",shipping:"Set up your delivery services",settings:"Manage your store preferences",audit_logs:"No activity recorded yet"} as Record<string,string>)[kind]||"No records yet"} description={query||statusFilter?"Try another search or clear your filters.":({users:"Registered customers and their details will appear here.",enquiries:"New customer enquiries will appear here when received.",subscribers:"Confirmed subscriptions and consent records will appear here.",reviews:"Customer contributions stay private until reviewed and approved.",media:"Original photographs and films stay private until approved.",comparisons:"Genuine results require consent and evidence before publication.",shipping:"Only approved delivery services are offered during checkout.",promotions:"Create a draft with clear dates, eligibility and approved terms."} as Record<string,string>)[kind]||"New records will appear here as your team manages the store."} action={query||statusFilter?<button className="adm-button" onClick={()=>{setQuery('');setStatusFilter('');setPage(1);}}>Clear filters</button>:null}/>}
          {!!visible.length && !busy && ['media','comparisons'].includes(kind) && <div className="adm-moderation-grid">{visible.map(row=><article className="adm-moderation-card" key={row._id}><div className="adm-media-pair">{(kind==='comparisons'?['before','after']:['image']).map(key=><figure key={key}><AdminMedia source={String(row[key]||'')} token={token} label={key+' submitted by '+(row.name||'customer')}/><figcaption>{key==='image'?(row.video?'Film poster':'Photograph'):key}</figcaption></figure>)}</div><div><StatusBadge value={row.status}/><h3>{row.name||'Customer contribution'}</h3><p>{String(row.caption||row.text||'Review original media, permission and evidence before publishing.').slice(0,160)}</p><small>{row.consentRecord?'Consent supplied':'Consent needed'} · {row.evidenceRecord?'Evidence supplied':'Evidence needed'}</small><button className="adm-button" onClick={()=>{setSelected(row);setEditing(true);}}>Review submission</button></div></article>)}</div>}
          {!!visible.length && !busy && !['media','comparisons'].includes(kind) && <div
            tabIndex={0}
            role="region"
            aria-label="Management records"
            style={{ overflowX: "auto" }}
          >
            <table style={{ width: "100%", textAlign: "left" }}>
              <thead>
                <tr>
                  {(managementColumns[kind]||['Name','Product','Status']).map(label=><th key={label}>{label}</th>)}
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row._id}>
                    {managementCells(kind,row).map((value, i) => (
                      <td key={i}>
                        {typeof value === "string" && ['approved','published','draft','rejected','new','resolved','subscribed','unsubscribed','open','closed'].includes(value) ? <StatusBadge value={value}/> : typeof value === "string" &&
                        /^\d{4}-\d{2}-\d{2}T/.test(value)
                          ? new Date(value).toLocaleDateString("en-GB", {
                              timeZone: "Europe/London",
                            })
                          : String(value ?? "—").replaceAll("_", " ")}
                      </td>
                    ))}
                    <td>
                      <button
                        onClick={() => {
                          setSelected(row);
                          if (canCreate) setEditing(true);
                        }}
                      >
                        {canCreate ? "Edit" : "View details"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
          {selected && !canCreate && (
            <section
              style={{
                padding: 20,
                background: "#f8f4ef",
                borderRadius: 12,
                marginTop: 20,
              }}
            >
              <div className="adm-record-heading">
                <div>
                  <p className="adm-breadcrumb">Selected record</p>
                  <h2>
                    {kind === "orders"
                      ? selected.reference
                      : kind === "users"
                        ? selected.name || "Customer profile"
                        : kind === "conversations"
                          ? "Customer conversation"
                          : kind === "enquiries"
                            ? String(selected.subject || "Customer enquiry")
                            : "Record details"}
                  </h2>
                </div>
                <button onClick={() => setSelected(null)}>Close details</button>
              </div>
              <dl className="adm-record-facts">
                {Object.entries(selected)
                  .filter(
                    ([key, value]) =>
                      ![
                        "_id",
                        "customerId",
                        "idempotencyKey",
                        "submittedBy",
                        "tokenHash",
                        "unsubscribeHash",
                        "password",
                        "__v",
                        "developmentOnly",
                        "messages",
                        "text",
                        "message",
                      ].includes(key) && typeof value !== "object",
                  )
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt>
                        {key
                          .replace(/Pence$/, " (GBP)")
                          .replace(/([A-Z])/g, " $1")}
                      </dt>
                      <dd>
                        {key.endsWith("Pence") && typeof value === "number"
                          ? new Intl.NumberFormat("en-GB", {
                              style: "currency",
                              currency: "GBP",
                            }).format(value / 100)
                          : typeof value === "boolean"
                            ? value
                              ? "Yes"
                              : "No"
                            : typeof value === "string" &&
                                /^\d{4}-\d{2}-\d{2}T/.test(value)
                              ? new Date(value).toLocaleString("en-GB", {
                                  timeZone: "Europe/London",
                                })
                              : String(value).replaceAll("_", " ")}
                      </dd>
                    </div>
                  ))}
              </dl>
              {typeof selected.message === "string" && (
                <blockquote className="adm-customer-message">
                  {selected.message}
                </blockquote>
              )}
              {Array.isArray(selected.addresses) && (
                <div className="adm-address-grid">
                  {(selected.addresses as Record<string, string>[]).map(
                    (address, i) => (
                      <address key={i}>
                        {address.name}
                        <br />
                        {address.line1}
                        <br />
                        {address.city} {address.postcode}
                        <br />
                        {address.country}
                      </address>
                    ),
                  )}
                </div>
              )}
              {Array.isArray(selected.lines) && (
                <table style={{ width: "100%", marginBlock: 20 }}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Unit price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      selected.lines as {
                        name: string;
                        qty: number;
                        pricePence: number;
                      }[]
                    ).map((line, i) => (
                      <tr key={i}>
                        <td>{line.name}</td>
                        <td>{line.qty}</td>
                        <td>£{(line.pricePence / 100).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {selected.messages?.map((m, i) => (
                <p key={i} className="adm-chat-bubble" data-sender={m.sender}>
                  <strong>
                    {m.sender === "staff" ? "Your team" : "Customer"}
                  </strong>
                  {m.text}
                </p>
              ))}
              {kind === "conversations" && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await api(
                        "/admin/chat/" + selected._id + "/messages",
                        "POST",
                        { message: reply },
                        headers,
                      );
                      setReply("");
                      setMessage("Reply sent.");
                      await load();
                      setSelected(null);
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  <label>
                    Reply to customer
                    <textarea
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      required
                      maxLength={2000}
                      style={input}
                    />
                  </label>
                  <button>Send reply</button>
                </form>
              )}
              {kind === "enquiries" && (
                <button
                  onClick={async () => {
                    try {
                      await api(
                        "/admin/manage/enquiries/" + selected._id,
                        "PATCH",
                        {
                          status:
                            selected.status === "resolved" ? "new" : "resolved",
                        },
                        headers,
                      );
                      setSelected(null);
                      await load();
                      setMessage("Enquiry status updated.");
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  {selected.status === "resolved"
                    ? "Reopen enquiry"
                    : "Mark resolved"}
                </button>
              )}
              {kind === "orders" && (
                <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    try {
                      await api(
                        "/admin/manage/orders/" + selected._id,
                        "PATCH",
                        {
                          notes: String(data.get("notes") || ""),
                          trackingReference: String(
                            data.get("trackingReference") || "",
                          ),
                          trackingUrl: String(data.get("trackingUrl") || ""),
                        },
                        headers,
                      );
                      setMessage("Order notes and tracking saved.");
                      await load();
                      setSelected(null);
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                  style={{ marginBlock: 20 }}
                >
                  <label>
                    Internal notes
                    <textarea
                      name="notes"
                      defaultValue={String(selected.notes || "")}
                      style={input}
                    />
                  </label>
                  <label>
                    Carrier tracking reference
                    <input
                      name="trackingReference"
                      defaultValue={String(selected.trackingReference || "")}
                      style={input}
                    />
                  </label>
                  <label>
                    Carrier tracking link (HTTPS)
                    <input
                      name="trackingUrl"
                      type="url"
                      defaultValue={String(selected.trackingUrl || "")}
                      style={input}
                    />
                  </label>
                  <button>Save notes and tracking</button>
                </form>
              )}
              {kind === "orders" && (
                <div>
                  {(selected.status === "pending"
                    ? ["processing", "cancelled"]
                    : selected.status === "processing"
                      ? ["fulfilled", "cancelled"]
                      : []
                  ).map((status) => (
                    <button
                      key={status}
                      style={{ margin: 10 }}
                      onClick={async () => {
                        if (
                          status === "cancelled" &&
                          !confirm(
                            "Cancel this order? Its reserved or deducted stock will be restored.",
                          )
                        )
                          return;
                        try {
                          await api(
                            "/admin/manage/orders/" + selected._id,
                            "PATCH",
                            { status },
                            headers,
                          );
                          await load();
                          setSelected(null);
                        } catch (e) {
                          setError((e as Error).message);
                        }
                      }}
                    >
                      Mark {status}
                    </button>
                  ))}
                </div>
              )}
              <button
                style={{ display: "block", marginTop: 20 }}
                onClick={() => setSelected(null)}
              >
                Close details
              </button>
            </section>
          )}
          {!busy && <AdminPagination page={page} total={total} onPage={setPage}/>}
          {!busy && !query && !statusFilter && unfilteredTotal>0 && <p className="adm-definition">{unfilteredTotal} records in this workspace. Customer permissions and evidence requirements remain in force.</p>}
        </>
      )}
    </div>
  );
}
