import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import ProfilePage from "@/components/profile/ProfilePage";

export const Route = createFileRoute("/perfil")({
  component: ProfileProtected,
});

function ProfileProtected() {
  return (
    <ProtectedRoute roles={["student", "teacher", "admin"]}>
      <ProfilePage />
    </ProtectedRoute>
  );
}
