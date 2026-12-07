from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from backend.services.base import BaseService


class SubmissionService(BaseService):
    _table = "submissions"

    def get_by_task_and_student(self, task_id: str, student_id: str) -> dict[str, Any] | None:
        resp = self._query().select("*").eq("task_id", task_id).eq("student_id", student_id).maybe_single().execute()
        return resp.data

    def get_with_files(self, submission_id: str) -> dict[str, Any] | None:
        sub = self.find_by_id(submission_id)
        if not sub:
            return None
        files_resp = self._client.table("submission_files").select("*").eq("submission_id", submission_id).execute()
        sub["files"] = files_resp.data or []
        return sub

    def _enrich(self, subs: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if not subs:
            return subs
        student_ids = sorted({s.get("student_id") for s in subs if s.get("student_id")})
        task_ids = sorted({s.get("task_id") for s in subs if s.get("task_id")})

        students: dict[str, dict[str, Any]] = {}
        tasks: dict[str, dict[str, Any]] = {}
        if student_ids:
            sresp = self._client.table("profiles").select("id,full_name").in_("id", student_ids).execute()
            students = {r["id"]: r for r in (sresp.data or [])}
        if task_ids:
            tresp = self._client.table("tasks").select("id,title").in_("id", task_ids).execute()
            tasks = {r["id"]: r for r in (tresp.data or [])}

        for sub in subs:
            sid = sub.get("student_id")
            tid = sub.get("task_id")
            if sid in students:
                sub["student"] = students[sid]
            if tid in tasks:
                sub["task"] = tasks[tid]
        return subs

    def get_all_for_task(self, task_id: str) -> list[dict[str, Any]]:
        subs = self.find_all(filters={"task_id": task_id}, order_by="submitted_at")
        for sub in subs:
            files_resp = self._client.table("submission_files").select("*").eq("submission_id", sub["id"]).execute()
            sub["files"] = files_resp.data or []
        return self._enrich(subs)

    def get_all_submissions(self) -> list[dict[str, Any]]:
        subs = self.find_all(order_by="submitted_at")
        for sub in subs:
            files_resp = self._client.table("submission_files").select("*").eq("submission_id", sub["id"]).execute()
            sub["files"] = files_resp.data or []
        return self._enrich(subs)

    def create_submission(self, student_id: str, task_id: str) -> dict[str, Any]:
        return self.create({"task_id": task_id, "student_id": student_id, "status": "submitted"})

    def add_files(self, submission_id: str, files: list[dict[str, Any]]) -> list[dict[str, Any]]:
        rows = [{**f, "submission_id": submission_id} for f in files]
        resp = self._client.table("submission_files").insert(rows).execute()
        return resp.data or []

    def grade(self, submission_id: str, score: float, feedback: str) -> dict[str, Any] | None:
        return self.update(submission_id, {
            "status": "graded",
            "score": score,
            "feedback": feedback,
            "graded_at": datetime.now(timezone.utc).isoformat(),
        })
