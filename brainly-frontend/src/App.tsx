import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { SignIn, SignUp, useAuth } from '@clerk/react';
import { Analytics } from '@vercel/analytics/react';
import { Dashboard } from './components/dashboard';
import { SharedDashboard } from './components/sharedDashboard';
import { BrainExpoLanding } from './components/BrainExpoLanding';
import { SettingsDialogProvider } from './components/settings/SettingsDialogProvider';
import { BillingProvider } from './billing/BillingProvider';
import { Unsubscribe } from './pages/Unsubscribe';
import { TermsOfService } from './pages/Terms';
import { PrivacyPolicy } from './pages/Privacy';
import { AdminEmail } from './pages/Admin';
import { Loader } from './icons/loader';

export default function App() {
  return (
    <BrowserRouter>
      <BillingProvider>
      <SettingsDialogProvider>
        <Routes>
        <Route
          path="/"
          element={<HomePage />}
        />

        <Route
          path="/dashboard"
          element={<ProtectedDashboard />}
        />
        <Route
          path="/admin/email"
          element={<ProtectedAdmin />}
        />

        <Route
          path="/sign-in/*"
          element={<AccountGate mode="sign-in" />}
        />

        <Route
          path="/sign-up/*"
          element={<AccountGate mode="sign-up" />}
        />

        <Route path="/share/:hash" element={<SharedDashboard />} />
        <Route path="/unsubscribe" element={<Unsubscribe />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />

        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SettingsDialogProvider>
      </BillingProvider>
      <Analytics />
    </BrowserRouter>
  )
}

function AccountGate({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [params] = useSearchParams();
  const paid = params.get("checkout") === "paid" || params.get("status") === "succeeded";
  const signInUrl = paid ? "/sign-in?checkout=paid" : "/sign-in";
  const signUpUrl = paid ? "/sign-up?checkout=paid" : "/sign-up";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-bg px-4 py-10">
      {paid && (
        <p className="max-w-md text-center text-sm text-fg">
          Payment received. Create an account, or sign in, with the same email
          you used at checkout. Premium is added to that account.
        </p>
      )}
      {mode === "sign-in" ? (
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl={signUpUrl}
          forceRedirectUrl="/dashboard"
        />
      ) : (
        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl={signInUrl}
          forceRedirectUrl="/dashboard"
        />
      )}
    </div>
  );
}

/**
 * Clerk's own hint, readable before its script loads: `__client_uat` holds the
 * last sign-in time, and is 0 or missing when signed out.
 */
function wasSignedIn() {
  return /(?:^|;\s*)__client_uat(?:_[^=]+)?=[1-9]/.test(document.cookie);
}

function HomePage() {
  const { isSignedIn, isLoaded } = useAuth();

  // Visitors get the landing page at once. Only someone on their way to the
  // dashboard waits, so the landing page never flashes past them.
  if (!isLoaded && wasSignedIn()) {
    return <Loader />;
  }

  // If already signed in, go straight to dashboard
  if (isSignedIn) {
    return <Navigate to="/dashboard" replace />;
  }

  return <BrainExpoLanding />;
}

function ProtectedDashboard() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) {
    return <Loader />;
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />;
  }

  return <Dashboard />;
}

function ProtectedAdmin() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) {
    return <Loader />;
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />;
  }

  // Ideally you'd do a role check here in the future
  return <AdminEmail />;
}
