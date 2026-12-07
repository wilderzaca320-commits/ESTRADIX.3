from __future__ import annotations

from typing import Any

from backend.services.base import BaseService


class TaskService(BaseService):
    _table = "tasks"

    def list_published(self) -> list[dict[str, Any]]:
        return self.find_all(filters={"status": "published"}, order_by="created_at")

    def list_all(self) -> list[dict[str, Any]]:
        return self.find_all(order_by="created_at")

    def get_with_files(self, task_id: str) -> dict[str, Any] | None:
        task = self.find_by_id(task_id)
        if not task:
            return None
        files_resp = self._client.table("task_files").select("*").eq("task_id", task_id).execute()
        task["files"] = files_resp.data or []
        return task

    def create_task(self, data: dict[str, Any], created_by: str) -> dict[str, Any]:
        data["created_by"] = created_by
        return self.create(data)

    def add_files(self, task_id: str, files: list[dict[str, Any]]) -> list[dict[str, Any]]:
        rows = [{**f, "task_id": task_id} for f in files]
        resp = self._client.table("task_files").insert(rows).execute()
        return resp.data or []

    def delete_files_for_task(self, task_id: str) -> None:
        self._client.table("task_files").delete().eq("task_id", task_id).execute()

    def soft_delete(self, task_id: str) -> dict[str, Any] | None:
        return self.update(task_id, {"status": "closed"})
