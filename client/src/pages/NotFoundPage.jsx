import { Link, useNavigate } from "react-router";
import { useAuth } from "../hooks/useAuth";
import AuthShell from "../ui/AuthShell";
import Button from "../ui/Button";

function NotFoundPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <AuthShell title="Page not found" subtitle="This page doesn't exist or has moved.">
      <div className="flex flex-col gap-2">
        <Link to={user ? "/home" : "/"} className="rounded-full">
          <Button size="lg" tabIndex={-1} className="w-full">
            Back to home
          </Button>
        </Link>
        <Button variant="ghost" onClick={() => navigate(-1)} className="w-full">
          Go back
        </Button>
      </div>
    </AuthShell>
  );
}

export default NotFoundPage;
