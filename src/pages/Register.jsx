import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function Register() {
  const { register, error } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setLocalError("");
    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters long");
      return;
    }
    setLoading(true);
    const success = await register(name, email, password, role);
    setLoading(false);
    if (success) {
      toast.success("Account created successfully!");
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
              data-testid="register-logo"
              className="w-12 h-12 rounded-md object-cover ring-1 ring-clinical-border"
            />
            <div>
              <div className="clinical-label">AI Clinical Decision Support</div>
              <h1 className="font-heading text-2xl tracking-tight">SepsisWatch</h1>
            </div>
          </div>
          <p className="text-sm text-clinical-subtle mt-4 mb-6 leading-relaxed">
            Create your credentials to join the clinical research cohort.
          </p>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="name" className="clinical-label">Full Name</Label>
              <Input
                id="name"
                data-testid="register-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Dr. John Doe"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="email" className="clinical-label">Email</Label>
              <Input
                id="email"
                data-testid="register-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="researcher@icu.org"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password" className="clinical-label">Password (min 6 characters)</Label>
              <Input
                id="password"
                data-testid="register-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="clinical-label">Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger data-testid="register-role-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User (Standard Access)</SelectItem>
                  <SelectItem value="admin">Admin (Audit Access)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {localError || error ? (
              <div
                data-testid="register-error-message"
                className="text-sm text-clinical-critical bg-clinical-critical/10 border border-clinical-critical/30 rounded-md px-3 py-2"
              >
                {localError || error}
              </div>
            ) : null}

            <Button
              type="submit"
              data-testid="register-submit-button"
              disabled={loading}
              className="w-full bg-clinical-sage hover:bg-clinical-sageHover text-white mt-2"
            >
              {loading ? "Registering…" : "Register"}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-clinical-border text-center text-xs text-clinical-subtle">
            Already have an account?{" "}
            <Link to="/login" data-testid="login-link" className="text-clinical-sage hover:underline font-semibold">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
