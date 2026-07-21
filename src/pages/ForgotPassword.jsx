import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function ForgotPassword() {
  const { forgotPasswordRequest, forgotPasswordReset, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState(1); // 1 = request pin, 2 = verify and reset
  const [loading, setLoading] = useState(false);
  const [generatedPin, setGeneratedPin] = useState("");
  const [localError, setLocalError] = useState("");

  async function handleRequestPin(e) {
    e.preventDefault();
    setLocalError("");
    setLoading(true);
    const data = await forgotPasswordRequest(email);
    setLoading(false);
    if (data && data.pin) {
      setGeneratedPin(data.pin);
      setStep(2);
      toast.success("Reset PIN generated!");
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setLocalError("");
    if (newPassword.length < 6) {
      setLocalError("Password must be at least 6 characters long");
      return;
    }
    setLoading(true);
    const success = await forgotPasswordReset(email, pin, newPassword);
    setLoading(false);
    if (success) {
      toast.success("Password updated successfully!");
      navigate("/login");
    }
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
              data-testid="forgot-password-logo"
              className="w-12 h-12 rounded-md object-cover ring-1 ring-clinical-border"
            />
            <div>
              <div className="clinical-label">AI Clinical Decision Support</div>
              <h1 className="font-heading text-2xl tracking-tight">SepsisWatch</h1>
            </div>
          </div>
          <h2 className="font-heading text-lg mt-6 mb-4 font-semibold">Reset Password</h2>

          {step === 1 ? (
            <form onSubmit={handleRequestPin} className="space-y-4">
              <p className="text-sm text-clinical-subtle leading-relaxed">
                Enter your registered email address to request a temporary 6-digit verification PIN.
              </p>
              <div className="space-y-1">
                <Label htmlFor="email" className="clinical-label">Email Address</Label>
                <Input
                  id="email"
                  data-testid="forgot-email-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="researcher@icu.org"
                />
              </div>

              {localError || error ? (
                <div
                  data-testid="forgot-error-message"
                  className="text-sm text-clinical-critical bg-clinical-critical/10 border border-clinical-critical/30 rounded-md px-3 py-2"
                >
                  {localError || error}
                </div>
              ) : null}

              <Button
                type="submit"
                data-testid="forgot-request-button"
                disabled={loading}
                className="w-full bg-clinical-sage hover:bg-clinical-sageHover text-white"
              >
                {loading ? "Generating PIN…" : "Generate Reset PIN"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="bg-clinical-sage/10 border border-clinical-sage/30 rounded-md p-3 text-xs text-clinical-subtle mb-2">
                <span className="font-semibold text-clinical-text">PIN Code Received:</span>
                <div className="text-lg font-mono tracking-widest text-clinical-sage font-bold mt-1">
                  {generatedPin}
                </div>
                <div className="mt-1">Please type this PIN code below to confirm password reset.</div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="pin" className="clinical-label">Verification PIN</Label>
                <Input
                  id="pin"
                  data-testid="forgot-pin-input"
                  type="text"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  required
                  placeholder="123456"
                  className="font-mono text-center tracking-widest"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="newPassword" className="clinical-label">New Password (min 6 chars)</Label>
                <Input
                  id="newPassword"
                  data-testid="forgot-new-password-input"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              {localError || error ? (
                <div
                  data-testid="forgot-error-message"
                  className="text-sm text-clinical-critical bg-clinical-critical/10 border border-clinical-critical/30 rounded-md px-3 py-2"
                >
                  {localError || error}
                </div>
              ) : null}

              <Button
                type="submit"
                data-testid="forgot-reset-button"
                disabled={loading}
                className="w-full bg-clinical-sage hover:bg-clinical-sageHover text-white"
              >
                {loading ? "Resetting…" : "Reset Password"}
              </Button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-clinical-border text-center text-xs text-clinical-subtle">
            Remembered your password?{" "}
            <Link to="/login" data-testid="login-link" className="text-clinical-sage hover:underline font-semibold">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
