import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginSchema } from "../../../schemas/authSchemas";
import { login, resendVerificationEmail } from "../../../services/authService";
import { useAuth } from "../../../hooks/useAuth";
import Alert from "../../../ui/Alert";
import AuthShell from "../../../ui/AuthShell";
import FormField, { inputBaseClasses } from "../../../ui/FormField";
import Button from "../../../ui/Button";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [resendMessage, setResendMessage] = useState("");
  const notice = location.state?.notice;

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      navigate("/home", { replace: true });
    },
    onError: (err) => {
      if (Array.isArray(err.errors)) {
        err.errors.forEach((item) => {
          if (item.field) {
            setError(item.field, { message: item.message });
          }
        });
      }
    },
  });

  const resendMutation = useMutation({
    mutationFn: resendVerificationEmail,
    onSuccess: (res) => {
      setResendMessage(res?.message || "Verification email has been sent. Check your inbox.");
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  const onSubmit = (data) => {
    setResendMessage("");
    loginMutation.mutate(data);
  };

  const isUnverifiedError = loginMutation.error?.message?.toLowerCase().includes("not verified");

  return (
    <AuthShell title="Log in" subtitle="Good to see you again.">
      {notice && (
        <Alert tone="success" className="mb-5">{notice}</Alert>
      )}

      {loginMutation.error && (
        <Alert className="mb-5">
          {loginMutation.error.message}
          {isUnverifiedError && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-3 w-full"
              isLoading={resendMutation.isPending}
              onClick={() => {
                const emailVal = getValues("email");
                if (emailVal) resendMutation.mutate(emailVal);
              }}
            >
              Send a new verification link
            </Button>
          )}
        </Alert>
      )}

      {resendMessage && (
        <Alert tone="success" className="mb-5">{resendMessage}</Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <FormField label="Email" htmlFor="login-email" required error={errors.email?.message}>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className={inputBaseClasses}
            {...register("email")}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="login-password"
          required
          error={errors.password?.message}
        >
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            className={inputBaseClasses}
            {...register("password")}
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
          <Link
            to="/forgot-password"
            className="font-medium text-fg underline decoration-border-strong underline-offset-4 hover:decoration-fg"
          >
            Forgot password?
          </Link>
          <Link to="/verify-email" className="font-medium text-fg underline decoration-border-strong underline-offset-4 hover:decoration-fg">
            Have a verification token?
          </Link>
        </div>

        <Button type="submit" size="lg" isLoading={loginMutation.isPending} className="w-full">
          Log in
        </Button>

        <div className="pt-2 text-center text-base text-fg-secondary">
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="font-medium text-fg underline decoration-border-strong underline-offset-4 hover:decoration-fg">
            Sign up
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

export default Login;
