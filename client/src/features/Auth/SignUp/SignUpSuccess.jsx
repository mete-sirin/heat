import { useState } from "react";
import { Link, useLocation } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { resendVerificationEmail } from "../../../services/authService";
import Alert from "../../../ui/Alert";
import AuthShell from "../../../ui/AuthShell";
import Button from "../../../ui/Button";
import Icon from "../../../ui/Icon";
import { inputBaseClasses } from "../../../ui/FormField";

function SignUpSuccess() {
  const location = useLocation();
  const initialEmail = location.state?.email || "";
  const warning = location.state?.warning || null;

  const [email, setEmail] = useState(initialEmail);
  const [feedback, setFeedback] = useState("");

  const resendMutation = useMutation({
    mutationFn: resendVerificationEmail,
    onSuccess: (res) => {
      setFeedback(
        res?.message ||
          "If an account with this email exists and is not yet verified, a verification email has been sent.",
      );
    },
  });

  return (
    <AuthShell
      title="Check your email"
      subtitle="Verify your email address to activate your account."
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4 rounded-3xl bg-accent-soft p-4">
          <Icon name="mail" className="h-6 w-6 text-fg" />
          <p className="min-w-0 text-base leading-snug text-fg">
            We sent a confirmation link to{" "}
            <span className="break-words font-medium">{email || "your address"}</span>.
          </p>
        </div>

        {warning && (
          <Alert tone="warning">{warning}</Alert>
        )}

        <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed text-fg-secondary">
          <li>Click the verification link in the email to activate your account.</li>
          <li>If you do not see it within a few minutes, check your spam folder.</li>
          <li>
            Already have the token string?{" "}
            <Link to="/verify-email" className="font-medium text-fg underline decoration-border-strong underline-offset-4 hover:decoration-fg">
              Verify manually here
            </Link>
            .
          </li>
        </ul>

        {/* Resend Verification Section */}
        <div className="flex flex-col gap-2 border-t border-border pt-6">
          <label htmlFor="resend-email-input" className="text-sm font-medium text-fg">
            Didn&apos;t receive the email?
          </label>
          <div className="flex gap-2">
            <input
              id="resend-email-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className={inputBaseClasses}
            />
            <Button
              type="button"
              variant="secondary"
              isLoading={resendMutation.isPending}
              disabled={!email.trim()}
              onClick={() => {
                setFeedback("");
                resendMutation.mutate(email.trim());
              }}
              className="shrink-0"
            >
              Resend
            </Button>
          </div>
          {feedback && <p className="text-sm font-medium text-success">{feedback}</p>}
          {resendMutation.error && (
            <p className="text-sm font-medium text-error">{resendMutation.error.message}</p>
          )}
        </div>

        <div className="pt-2">
          <Link to="/login" className="block w-full">
            <Button variant="primary" size="lg" className="w-full">
              Back to log in
            </Button>
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

export default SignUpSuccess;
