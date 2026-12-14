export type UserRole = { id: string; name: string };
export type ManagedUser = {
  id: string; firstName: string | null; lastName: string | null; email: string;
  active: boolean; createdAt: string; roles: UserRole[];
  invitationPending?: boolean;
};
export type UsersPage = { content: ManagedUser[]; page: number; size: number; totalElements: number; totalPages: number };
export type UserFilters = { search: string; active: string; roleId: string; page: number };
export type UserFormValues = { firstName: string; lastName: string; email: string; roleIds: string[] };
export type UserActionResult = { success: true } | { success: false; error: string; expired?: boolean };
