from __future__ import annotations

from typing import Any

from backend.services.base import BaseService


class ResourceService(BaseService):
    _table = "resources"

    def list_all(self, category: str | None = None, search: str | None = None) -> list[dict[str, Any]]:
        filters = {"category": category} if category else None
        resources = self.find_all(filters=filters, order_by="created_at")
        if search:
            search_lower = search.lower()
            resources = [r for r in resources if search_lower in (r.get("title", "") or "").lower() or search_lower in (r.get("description", "") or "").lower()]
        return resources

    def create_resource(self, data: dict[str, Any], uploaded_by: str) -> dict[str, Any]:
        data["uploaded_by"] = uploaded_by
        return self.create(data)
