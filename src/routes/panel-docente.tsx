import { createFileRoute, Outlet } from "@tanstack/react-router";
import ProtectedPage from "@/components/layout/ProtectedPage";

export const Route = createFileRoute("/panel-docente")({
  component: () => (
    <ProtectedPage roles={["teacher"]}>
      <Outlet />
    </ProtectedPage>
  ),
});
