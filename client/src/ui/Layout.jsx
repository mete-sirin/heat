import { Suspense, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../hooks/useAuth";
import SpendingFormModal from "../features/Spendings/SpendingFormModal";
import SubscriptionFormModal from "../features/Subscriptions/SubscriptionFormModal";
import Avatar from "./Avatar";
import BottomNav from "./BottomNav";
import Logo from "./Logo";
import PageLoader from "./PageLoader";
import Sidebar from "./Sidebar";

const CLOSED = { open: false, item: null };

function Layout() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const [spendingModal, setSpendingModal] = useState(CLOSED);
  const [subscriptionModal, setSubscriptionModal] = useState(CLOSED);

  if (isLoading) {
    return <PageLoader fullScreen label="Loading your account" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Pages reach these through useOutletContext(). Pass a row to edit it, nothing to add one.
  const openSpending = (item = null) => setSpendingModal({ open: true, item });
  const openSubscription = (item = null) => setSubscriptionModal({ open: true, item });

  const addsSubscription = location.pathname.startsWith("/subscriptions");
  const addLabel = addsSubscription ? "Add subscription" : "Add spending";
  const handleAdd = () => (addsSubscription ? openSubscription() : openSpending());

  return (
    <div className="min-h-dvh w-full bg-app text-fg lg:flex">
      <Sidebar user={user} addLabel={addLabel} onAdd={handleAdd} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] lg:hidden">
          <Link to="/home" aria-label="HEAT home" className="rounded-xl">
            <Logo />
          </Link>
          <Link to="/settings" aria-label="Settings" className="rounded-full">
            <Avatar user={user} />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-6 lg:max-w-5xl lg:px-10 lg:pb-16 lg:pt-10">
          <Suspense fallback={<PageLoader label="Loading page" />}>
            <Outlet context={{ openSpending, openSubscription }} />
          </Suspense>
        </main>
      </div>

      <BottomNav addLabel={addLabel} onAdd={handleAdd} />

      {/* Closing keeps the item, so the title does not change while the sheet slides away */}
      <SpendingFormModal
        isOpen={spendingModal.open}
        editingSpending={spendingModal.item}
        onClose={() => setSpendingModal((prev) => ({ ...prev, open: false }))}
      />
      <SubscriptionFormModal
        isOpen={subscriptionModal.open}
        editingSubscription={subscriptionModal.item}
        onClose={() => setSubscriptionModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}

export default Layout;
