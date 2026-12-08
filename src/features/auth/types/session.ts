export type AuthenticatedUser = {
  email: string;
  roles: string[];
  permissions: string[];
  firstName?: string | null;
  lastName?: string | null;
  profileImageUrl?: string | null;
};

export type SessionProfile = Pick<AuthenticatedUser, "email" | "firstName" | "lastName" | "profileImageUrl">;

// A user can hold multiple roles. Keep routing precedence in one place.
export function getUserHome(user: AuthenticatedUser): string {
  if (user.roles.includes("SUPER_ADMIN")) return "/superadmin";
  if (user.roles.includes("ADMIN")) return "/admin";
  return "/cuenta";
}
