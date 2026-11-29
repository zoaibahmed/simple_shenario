import {AdminNotice,AdminSkeleton,StatusBadge} from "@/components/admin/AdminUI";
import {useAdminConfirm} from "@/components/admin/useAdminConfirm";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
const roles = [
  "ADMIN",
  "SUPER_ADMIN",
  "STORE_MANAGER",
  "ORDER_MANAGER",
  "CUSTOMER_SUPPORT",
  "CONTENT_MANAGER",
  "CUSTOMER",
];
export default function StaffPanel({ token }: { token: string }) {
  const {confirm:askConfirm,dialog}=useAdminConfirm();
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
  const [staff, setStaff] = useState<
      { _id: string; name: string; email: string; role: string }[]
    >([]),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const headers = { Authorization: "Bearer " + token };
  async function load() {
    const result = await api<{ items: typeof staff }>(
      "/admin/staff",
      "GET",
      undefined,
      headers,
    );
    setStaff(result.items);
  }
  useEffect(() => {
    void api<{ items: typeof staff }>("/admin/staff", "GET", undefined, {
      Authorization: "Bearer " + token,
    })
      .then((result) => setStaff(result.items))
      .catch((e) => setError(e.message)).finally(()=>setLoading(false));
  }, [token]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if(busy)return;setBusy(true);setError('');setMessage('');
    try {
      await api("/admin/staff", "POST", Object.fromEntries(form), headers);
      setMessage("Staff account created. Share its credentials securely.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {setBusy(false);}
  }
  return (
    <div className="adm-staff-workspace">
      {dialog}
      {error && <AdminNotice error>{error}</AdminNotice>}
      {message && <AdminNotice>{message}</AdminNotice>}
      {loading&&<AdminSkeleton label="Loading staff accounts"/>}
      <h2 style={{ fontSize: 22 }}>Staff and permissions</h2>
      <p style={{ marginBlock: 16 }}>
        Owner access only. Staff roles control the actions available in the API.
      </p>
      <div className="adm-form-section" style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", textAlign: "left" }}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((person) => (
              <tr key={person._id}>
                <td><strong>{person.name}</strong><StatusBadge value={person.role}/></td>
                <td>{person.email}</td>
                <td>
                  <select
                    aria-label={"Role for " + person.email}
                    value={person.role}
                    onChange={async (e) => {
                      const role = e.target.value;
                      if (
                        !await askConfirm({title:"Change staff permissions?",description:"This changes the account’s permissions and signs out its existing sessions.",confirmLabel:"Update permissions"})
                      )
                        return;
                      try {
                        await api(
                          "/admin/staff/" + person._id,
                          "PATCH",
                          { role },
                          headers,
                        );
                        await load();
                      } catch (e) {
                        setError((e as Error).message);
                      }
                    }}
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {role.toLowerCase().replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 style={{ fontSize: 20, marginTop: 30 }}>Add staff member</h3>
      <form
        onSubmit={create}
        className="adm-form-section"
        style={{ display: "grid", gap: 17, maxWidth: 700, marginTop: 20 }}
      >
        {["name", "email", "password"].map((key) => (
          <label key={key}>
            {key}
            <input
              name={key}
              type={
                key === "password"
                  ? "password"
                  : key === "email"
                    ? "email"
                    : "text"
              }
              required
              minLength={key === "password" ? 16 : 1}
              style={{
                display: "block",
                width: "100%",
                border: "1px solid #ccc",
                borderRadius: 8,
                padding: 12,
              }}
            />
          </label>
        ))}
        <label>
          Role
          <select name="role" style={{ marginLeft: 15 }}>
            {roles
              .filter((role) => role !== "CUSTOMER")
              .map((role) => (
                <option key={role} value={role}>
                  {role.toLowerCase().replaceAll("_", " ")}
                </option>
              ))}
          </select>
        </label>
        <button className="adm-button-primary" disabled={busy}>{busy?"Creating account…":"Add staff member"}</button>
      </form>
    </div>
  );
}
