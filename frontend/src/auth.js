import { apiFetch, clearToken } from "./api";

export async function fetchCurrentUser() {
  try {
    return await apiFetch("/me");
  } catch (err) {
    clearToken();
    throw err;
  }
}

export function canAccess(user, page) {
  if (!user) return false;
  const role = user.role_id;

  // Seed roles commonly map: Admin=1, Manager=2, Sales=3
  // Keep permissive for business pages, restricted for users/backup.
  if (page === "users" || page === "backup") {
    return role === 1 || role === 2;
  }
  return true;
}
