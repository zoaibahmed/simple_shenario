const pages = [
  "Overview",
  "Reports",
  "Products",
  "Inventory",
  "Orders",
  "Customers",
  "Promotions",
  "Contact enquiries",
  "Live chat",
  "Newsletter",
  "Reviews",
  "Customer media",
  "Before & After",
  "Announcements",
  "Shipping",
  "System settings",
  "Staff & permissions",
  "Audit logs",
];
const scope: Record<string, string[]> = {
  STORE_MANAGER: pages.filter(
    (page) =>
      !["System settings", "Staff & permissions", "Audit logs"].includes(page),
  ),
  ORDER_MANAGER: ["Overview", "Orders", "Reports"],
  CONTENT_MANAGER: [
    "Overview",
    "Reviews",
    "Customer media",
    "Before & After",
    "Announcements",
  ],
  CUSTOMER_SUPPORT: ["Overview", "Customers", "Contact enquiries", "Live chat"],
};
export function canOpenAdminPage(role: string, page: string) {
  return (
    pages.includes(page) &&
    (role === "SUPER_ADMIN" ||
      (role === "ADMIN" && page !== "Staff & permissions") ||
      Boolean(scope[role]?.includes(page)))
  );
}
