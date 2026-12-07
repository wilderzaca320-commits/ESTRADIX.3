from __future__ import annotations

from typing import Any

from backend.services.base import BaseService


class UserService(BaseService):
    _table = "profiles"

    def get_profile(self, user_id: str) -> dict[str, Any] | None:
        return self.find_by_id(user_id)

    def update_profile(self, user_id: str, **fields: Any) -> dict[str, Any] | None:
        data: dict[str, Any] = {k: v for k, v in fields.items() if v is not None}
        return self.update(user_id, data)

    def list_users(self, role: str | None = None, search: str | None = None) -> list[dict[str, Any]]:
        filters = {"role": role} if role else None
        users = self.find_all(filters=filters, order_by="created_at")
        if search:
            search_lower = search.lower()
            users = [u for u in users if search_lower in (u.get("full_name", "") or "").lower()]
        return users

    def count_by_role(self) -> dict[str, int]:
        roles = ["student", "teacher", "admin"]
        return {r: self.count(filters={"role": r}) for r in roles}

    def toggle_role(self, user_id: str) -> dict[str, Any] | None:
        current = self.find_by_id(user_id)
        if not current or current.get("role") == "admin":
            return None
        new_role = "teacher" if current["role"] == "student" else "student"
        return self.update(user_id, {"role": new_role})

    def create_teacher(self, email: str, password: str, full_name: str) -> dict[str, Any]:
        from backend.supabase import get_supabase_admin
        admin = get_supabase_admin()
        result = admin.auth.admin.create_user(
            email=email,
            password=password,
            email_confirm=True,
            user_metadata={"full_name": full_name, "role": "teacher"},
        )
        user = result.user
        self.create({"id": user.id, "full_name": full_name, "role": "teacher"})
        return {"id": user.id, "email": email, "full_name": full_name, "role": "teacher"}
