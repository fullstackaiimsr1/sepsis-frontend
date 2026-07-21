import React, { useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { Activity } from "lucide-react";

export default function Login() {
  const { user, login, error } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (user && user !== false && user !== null) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    await login(email, password);
    setLoading(false);
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{
        backgroundImage:
          "linear-gradient(rgba(249,248,246,0.92), rgba(249,248,246,0.92)), url('https://images.unsplash.com/photo-1759262151080-e05ba1c6294f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwyfHxtaW5pbWFsaXN0JTIwbWVkaWNhbCUyMGNsaW5pYyUyMGludGVyaW9yJTIwd2FybSUyMG5ldXRyYWx8ZW58MHx8fHwxNzgxMDg0NTUwfDA&ixlib=rb-4.1.0&q=85')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="w-full max-w-md animate-fade-up">
        <div className="bg-white border border-clinical-border rounded-lg shadow-sm p-8">
          <div className="flex items-center gap-3 mb-1">
            <img
              src="https://customer-assets.emergentagent.com/job_clinical-data-vault-2/artifacts/o4g66y7v_AICDSS.png"
              alt="SepsisWatch logo"
              data-testid="login-logo"
              className="w-12 h-12 rounded-md object-cover ring-1 ring-clinical-border"
            />
            <div>
              <div className="clinical-label">AI Clinical Decision Support</div>
              <h1 className="font-heading text-2xl tracking-tight">SepsisWatch <span className="text-clinical-subtle text-base font-normal">(AICDSS)</span></h1>
            </div>
          </div>
          <p className="text-sm text-clinical-subtle mt-6 mb-8 leading-relaxed">
            Sign in with your researcher credentials to manage patient enrollments,
            clinical logs and daily SOFA-scored assessments.
          </p>

          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="clinical-label">Email</Label>
              <Input
                id="email"
                data-testid="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="researcher@icu.org"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="clinical-label">Password</Label>
              <Input
                id="password"
                data-testid="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            {error ? (
              <div
                data-testid="login-error-message"
                className="text-sm text-clinical-critical bg-clinical-critical/10 border border-clinical-critical/30 rounded-md px-3 py-2"
              >
                {error}
              </div>
            ) : null}

            <Button
              type="submit"
              data-testid="login-submit-button"
              disabled={loading}
              className="w-full bg-clinical-sage hover:bg-clinical-sageHover text-white"
            >
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs">
            <Link to="/forgot-password" data-testid="forgot-password-link" className="text-clinical-sage hover:underline">
              Forgot password?
            </Link>
            <Link to="/register" data-testid="register-link" className="text-clinical-sage hover:underline">
              Create an account
            </Link>
          </div>

          <div className="mt-8 pt-6 border-t border-clinical-border text-xs text-clinical-subtle">
          </div>
        </div>
      </div>
    </div>
  );
}
