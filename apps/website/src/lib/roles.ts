/**
 * Six separate roles. The database (RLS + functions) is what really enforces them;
 * this file only decides which screens to show. Never rely on it alone.
 */
export type Role = "customer" | "cashier" | "kitchen" | "manager" | "admin" | "owner";

export const ROLE_LABEL: Record<Role, string> = {
  customer: "Customer",
  cashier: "Cashier",
  kitchen: "Kitchen staff",
  manager: "Manager",
  admin: "Admin",
  owner: "Owner",
};

export type Area = "pos" | "kitchen" | "manager" | "admin" | "owner";

export const AREA_ROLES: Record<Area, Role[]> = {
  pos: ["cashier", "manager", "admin", "owner"],
  kitchen: ["kitchen", "manager", "admin", "owner"],
  manager: ["manager", "admin", "owner"],
  admin: ["admin", "owner"],
  owner: ["owner"],
};

export const AREA_LABEL: Record<Area, string> = {
  pos: "POS",
  kitchen: "Kitchen",
  manager: "Manager",
  admin: "Admin",
  owner: "Owner settings",
};

export function canAccess(role: Role | null | undefined, area: Area): boolean {
  return !!role && AREA_ROLES[area].includes(role);
}

export function areasFor(role: Role | null | undefined): Area[] {
  return (Object.keys(AREA_ROLES) as Area[]).filter((a) => canAccess(role, a));
}
