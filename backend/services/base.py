from __future__ import annotations

from abc import ABC
from typing import Any

from supabase import Client


class BaseService(ABC):
    _table: str

    def __init__(self, client: Client | None = None, table: str | None = None) -> None:
        self._client_ref = client
        self._table_name = table or self._table

    def _get_client(self) -> Client:
        if self._client_ref is not None:
            return self._client_ref
        from backend.supabase import get_supabase_admin
        return get_supabase_admin()

    def _query(self):
        return self._get_client().table(self._table_name)

    @property
    def _client(self) -> Client:
        return self._get_client()

    def find_by_id(self, record_id: str) -> dict[str, Any] | None:
        resp = self._query().select("*").eq("id", record_id).maybe_single().execute()
        return resp.data

    def find_all(self, filters: dict[str, Any] | None = None, order_by: str | None = None, ascending: bool = False) -> list[dict[str, Any]]:
        q = self._query().select("*")
        if filters:
            for col, val in filters.items():
                if val is not None:
                    q = q.eq(col, val)
        if order_by:
            q = q.order(order_by, desc=not ascending)
        resp = q.execute()
        return resp.data or []

    def create(self, data: dict[str, Any]) -> dict[str, Any]:
        resp = self._query().insert(data).execute()
        return resp.data[0] if resp.data else data

    def update(self, record_id: str, data: dict[str, Any]) -> dict[str, Any] | None:
        cleaned = {k: v for k, v in data.items() if v is not None}
        if not cleaned:
            return self.find_by_id(record_id)
        resp = self._query().update(cleaned).eq("id", record_id).execute()
        return resp.data[0] if resp.data else None

    def delete(self, record_id: str) -> bool:
        self._query().delete().eq("id", record_id).execute()
        return True

    def count(self, filters: dict[str, Any] | None = None) -> int:
        q = self._query().select("id", count="exact")
        if filters:
            for col, val in filters.items():
                if val is not None:
                    q = q.eq(col, val)
        resp = q.execute()
        return resp.count or 0
