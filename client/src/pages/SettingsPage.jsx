import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
} from "../schemas/authSchemas";
import { changePassword, deleteAccount, updateUser } from "../services/authService";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { formatMoney, formatMonthYear } from "../utils/formatters";
import ProfilePictureActions from "../features/Settings/ProfilePictureActions";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "../components/ui/drawer";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/ui/form";
import { Input } from "../components/ui/input";
import { CurrencyInput } from "../components/ui/currency-input";
import { Slider } from "../components/ui/slider";
import Alert from "../ui/Alert";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import ChipGroup from "../ui/ChipGroup";
import Icon from "../ui/Icon";
import PageHeader from "../ui/PageHeader";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: <Icon name="sun" className="h-4 w-4" /> },
  { value: "dark", label: "Dark", icon: <Icon name="moon" className="h-4 w-4" /> },
];

function Section({ title, description, children }) {
  return (
    <section className="flex flex-col gap-5 rounded-4xl border border-border bg-surface p-5 sm:p-7">
      <div>
        <h2 className="text-xl font-medium tracking-tight text-fg">{title}</h2>
        {description && <p className="num-meta mt-1">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, logout, isLoggingOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const initializedUserId = useRef(null);

  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  // 1. Update User Profile & Monthly Budget Form (PATCH /api/v1/auth/updateuser)
  const profileForm = useForm({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      timeZone: user?.time_zone || "Europe/Istanbul",
      budget: Number(user?.budget) > 0 ? Number(user.budget) : "",
    },
  });

  useEffect(() => {
    if (user && initializedUserId.current !== user.id) {
      initializedUserId.current = user.id;
      const initialBudget = Number(user.budget);
      profileForm.reset({
        fullName: user.fullName || "",
        timeZone: user.time_zone || "Europe/Istanbul",
        budget: initialBudget > 0 ? initialBudget : "",
      });
    }
  }, [user, profileForm]);

  const updateProfileMutation = useMutation({
    mutationFn: (values) =>
      updateUser({
        fullName: values.fullName,
        timeZone: values.timeZone,
        budget: Number(values.budget),
      }),
    onSuccess: async () => {
      setProfileMessage("Profile and monthly budget saved.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["auth", "me"] }),
        queryClient.invalidateQueries({ queryKey: ["summary"] }),
      ]);
    },
    onError: (err) => {
      if (Array.isArray(err.errors)) {
        err.errors.forEach((item) => {
          if (item.field) {
            profileForm.setError(item.field, { message: item.message });
          }
        });
      }
    },
  });

  // 2. Change Password Form (POST /api/v1/auth/changepassword)
  const passwordForm = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      newPasswordConfirm: "",
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: (res) => {
      setPasswordMessage(res?.message || "Password updated successfully.");
      passwordForm.reset();
    },
  });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // 3. Delete Account Form (DELETE /api/v1/auth/me) - GDPR / KVKK Right to Erasure
  const deleteForm = useForm({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: {
      password: "",
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: (values) => deleteAccount(values),
    onSuccess: () => {
      setIsDeleteModalOpen(false);
      deleteForm.reset();
      queryClient.setQueryData(["auth", "me"], null);
      queryClient.clear();
      navigate("/login", {
        replace: true,
        state: {
          notice: "Your account and all associated personal data have been permanently deleted.",
        },
      });
    },
  });

  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false);
    deleteForm.reset();
    deleteAccountMutation.reset();
  };

  const handleDeleteAccount = (values) => {
    deleteAccountMutation.mutate(values);
  };

  const handleSignOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" />

      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Avatar user={user} className="h-16 w-16 text-2xl" />
          <div className="min-w-0">
            <p className="truncate text-lg font-medium text-fg">
              {user?.fullName || "Your account"}
            </p>
            <p className="num-meta truncate">{user?.email}</p>
            <p className="num-meta">
              <span className={user?.isVerified ? "text-success" : "text-warning"}>
                {user?.isVerified ? "Verified" : "Not verified"}
              </span>
              {user?.createdAt ? ` · Joined ${formatMonthYear(user.createdAt)}` : ""}
            </p>
          </div>
        </div>
        <ProfilePictureActions hasPicture={Boolean(user?.profilePicture)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Section title="Budget and profile" description="Your monthly limit in Turkish Lira.">
          {updateProfileMutation.error && <Alert>{updateProfileMutation.error.message}</Alert>}
          {profileMessage && <Alert tone="success">{profileMessage}</Alert>}

          <Form {...profileForm}>
            <form
              onSubmit={profileForm.handleSubmit((values) => {
                setProfileMessage("");
                updateProfileMutation.mutate(values);
              })}
              noValidate
              className="flex flex-col gap-5"
            >
              <FormField
                control={profileForm.control}
                name="budget"
                render={({ field }) => {
                  const numericVal =
                    typeof field.value === "number" && !Number.isNaN(field.value)
                      ? Math.max(field.value, 0)
                      : 0;

                  // The slider ceiling grows whenever someone types more than ₺100,000
                  const dynamicMax =
                    numericVal > 100000 ? Math.ceil((numericVal * 1.5) / 50000) * 50000 : 100000;
                  const dynamicStep = dynamicMax > 100000 ? 2500 : 500;

                  return (
                    <FormItem>
                      <FormLabel>Monthly budget</FormLabel>
                      <FormControl>
                        <CurrencyInput
                          value={field.value}
                          onValueChange={(val) => field.onChange(val)}
                          className="h-16 text-2xl font-medium"
                        />
                      </FormControl>
                      <Slider
                        min={0}
                        max={dynamicMax}
                        step={dynamicStep}
                        value={[numericVal]}
                        onValueChange={([next]) => {
                          if (next !== numericVal) {
                            field.onChange(next > 0 ? next : "");
                          }
                        }}
                        aria-label="Adjust monthly budget"
                      />
                      <div className="num-meta -mt-2 flex justify-between">
                        <span>₺0</span>
                        <span>{formatMoney(dynamicMax).replace(".00", "")}</span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              <FormField
                control={profileForm.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full name</FormLabel>
                    <FormControl>
                      <Input autoComplete="name" placeholder="Your name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={profileForm.control}
                name="timeZone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time zone</FormLabel>
                    <FormControl>
                      <Input placeholder="Europe/Istanbul" {...field} />
                    </FormControl>
                    <FormDescription>Decides when your month starts.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                size="lg"
                isLoading={updateProfileMutation.isPending}
                className="w-full"
              >
                Save
              </Button>
            </form>
          </Form>
        </Section>

        <div className="flex flex-col gap-5">
          <Section title="Appearance">
            <ChipGroup
              label="Theme"
              options={THEME_OPTIONS}
              value={theme}
              onChange={(next) => setTheme(next)}
            />
          </Section>

          <Section title="Password">
            {changePasswordMutation.error && <Alert>{changePasswordMutation.error.message}</Alert>}
            {passwordMessage && <Alert tone="success">{passwordMessage}</Alert>}

            <Form {...passwordForm}>
              <form
                onSubmit={passwordForm.handleSubmit((values) => {
                  setPasswordMessage("");
                  changePasswordMutation.mutate(values);
                })}
                noValidate
                className="flex flex-col gap-5"
              >
                <FormField
                  control={passwordForm.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current password</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="current-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={passwordForm.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New password</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormDescription>8 to 64 characters.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={passwordForm.control}
                  name="newPasswordConfirm"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm new password</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  isLoading={changePasswordMutation.isPending}
                  className="w-full"
                >
                  Update password
                </Button>
              </form>
            </Form>
          </Section>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" isLoading={isLoggingOut} onClick={handleSignOut}>
          <Icon name="signOut" className="h-5 w-5" />
          Sign out
        </Button>
        <Button
          variant="ghost"
          className="text-error hover:bg-error-bg hover:text-error"
          onClick={() => setIsDeleteModalOpen(true)}
        >
          Delete account
        </Button>
      </div>

      <Drawer
        open={isDeleteModalOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseDeleteModal();
        }}
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Delete account</DrawerTitle>
            <DrawerDescription>This is permanent and cannot be undone.</DrawerDescription>
          </DrawerHeader>

          {deleteAccountMutation.error && (
            <Alert className="mb-4">{deleteAccountMutation.error.message}</Alert>
          )}

          <p className="mb-5 text-base leading-relaxed text-fg-secondary">
            Your profile, picture, budget, spendings and subscriptions are erased from the server
            right away, in line with GDPR and KVKK.
          </p>

          <Form {...deleteForm}>
            <form
              onSubmit={deleteForm.handleSubmit(handleDeleteAccount)}
              noValidate
              className="flex flex-col gap-5"
            >
              <FormField
                control={deleteForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Enter your password to confirm</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="current-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-col gap-2">
                <Button
                  type="submit"
                  size="lg"
                  variant="danger"
                  isLoading={deleteAccountMutation.isPending}
                  className="w-full"
                >
                  Permanently delete account
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleCloseDeleteModal}
                  disabled={deleteAccountMutation.isPending}
                  className="w-full"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
