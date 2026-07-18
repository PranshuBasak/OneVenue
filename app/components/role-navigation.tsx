import { ROLE_META, type Surface } from "../app-config";
import type { Role } from "@/lib/types";

export function RoleNavigation({
  surface,
  mobile = false,
  onNavigate,
}: {
  surface: Surface;
  mobile?: boolean;
  onNavigate: (role: Role) => void;
}) {
  return (
    <nav
      className={mobile ? "mobile-role-nav" : "role-nav"}
      aria-label={mobile ? "Mobile role workspaces" : "Role workspaces"}
    >
      {(Object.keys(ROLE_META) as Role[]).map((role) => (
        <button
          type="button"
          key={role}
          className={surface === role ? "active" : ""}
          aria-current={surface === role ? "page" : undefined}
          onClick={() => onNavigate(role)}
        >
          <span aria-hidden="true">{ROLE_META[role].icon}</span>
          {ROLE_META[role].short}
        </button>
      ))}
    </nav>
  );
}
