import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, API, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Download, LogOut, Plus, Stethoscope } from "lucide-react";

const COMORBIDITIES = ["DM", "HTN", "COPD", "CKD", "IHD", "Cardiac illness", "Immunocompromised"];

function NewPatientDialog({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    study_id: "",
    patient_name: "",
    age: "",
    gender: "M",
    icu_bed_number: "",
    cr_number: "",
    admission_time: "",
    admission_diagnosis: "",
    comorbidities: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  function toggleComorbidity(c) {
    setForm((f) => ({
      ...f,
      comorbidities: f.comorbidities.includes(c)
        ? f.comorbidities.filter((x) => x !== c)
        : [...f.comorbidities, c],
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setFormError("");
    if (!form.study_id.trim()) { setFormError("Study ID is required"); return; }
    const ageNum = Number(form.age);
    if (!Number.isFinite(ageNum) || ageNum < 18 || ageNum > 120) {
      setFormError("Age must be between 18 and 120"); return;
    }
    let admissionISO = null;
    if (form.admission_time) {
      const d = new Date(form.admission_time);
      if (!isNaN(d.getTime())) admissionISO = d.toISOString();
    }
    if (!admissionISO) { setFormError("Please pick a valid admission date & time"); return; }

    setSubmitting(true);
    try {
      await api.post("/patients", {
        study_id: form.study_id.trim(),
        patient_name: form.patient_name.trim() || "",
        age: ageNum,
        gender: form.gender,
        icu_bed_number: form.icu_bed_number.trim() || null,
        cr_number: form.cr_number.trim() || null,
        admission_time: admissionISO,
        admission_diagnosis: form.admission_diagnosis || "",
        comorbidities: form.comorbidities,
      });
      toast.success("Patient enrolled");
      setOpen(false);
      setForm({
        study_id: "", patient_name: "", age: "", gender: "M",
        icu_bed_number: "", cr_number: "",
        admission_time: "", admission_diagnosis: "", comorbidities: [],
      });
      onCreated();
    } catch (err) {
      const msg = formatApiError(err.response?.data?.detail) || err.message;
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          data-testid="enroll-patient-button"
          className="bg-clinical-sage hover:bg-clinical-sageHover text-white"
        >
          <Plus size={16} className="mr-2" /> Enroll Patient
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading">Enroll new patient</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-2 gap-5 pt-2">
          <div className="col-span-2 space-y-2">
            <Label htmlFor="study_id" className="clinical-label">Study ID *</Label>
            <Input
              id="study_id" data-testid="new-patient-study-id"
              required value={form.study_id}
              onChange={(e) => setForm({ ...form, study_id: e.target.value })}
              placeholder="ICU-2026-001"
            />
          </div>
          <div className="col-span-2 space-y-2">
            <Label htmlFor="patient_name" className="clinical-label">Patient name</Label>
            <Input
              id="patient_name" data-testid="new-patient-name"
              value={form.patient_name}
              onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
              placeholder="First and last name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="age" className="clinical-label">Age (18-120) *</Label>
            <Input
              id="age" data-testid="new-patient-age"
              required type="number" min={18} max={120}
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label className="clinical-label">Gender *</Label>
            <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
              <SelectTrigger data-testid="new-patient-gender"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="M">Male</SelectItem>
                <SelectItem value="F">Female</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cr_number" className="clinical-label">CR number</Label>
            <Input
              id="cr_number" data-testid="new-patient-cr-number"
              value={form.cr_number}
              onChange={(e) => setForm({ ...form, cr_number: e.target.value })}
              placeholder="Hospital CR / MRN"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="icu_bed_number" className="clinical-label">ICU bed number</Label>
            <Input
              id="icu_bed_number" data-testid="new-patient-bed-number"
              value={form.icu_bed_number}
              onChange={(e) => setForm({ ...form, icu_bed_number: e.target.value })}
              placeholder="e.g. ICU-B4"
            />
          </div>
          <div className="col-span-2 space-y-2">
            <Label htmlFor="admission_time" className="clinical-label">Admission time *</Label>
            <Input
              id="admission_time" data-testid="new-patient-admission-time"
              required type="datetime-local"
              value={form.admission_time}
              onChange={(e) => setForm({ ...form, admission_time: e.target.value })}
            />
          </div>
          <div className="col-span-2 space-y-2">
            <Label htmlFor="admission_diagnosis" className="clinical-label">Admission diagnosis</Label>
            <Textarea
              id="admission_diagnosis" data-testid="new-patient-diagnosis"
              value={form.admission_diagnosis}
              onChange={(e) => setForm({ ...form, admission_diagnosis: e.target.value })}
              rows={3}
            />
          </div>
          <div className="col-span-2 space-y-2">
            <Label className="clinical-label">Comorbidities</Label>
            <div className="grid grid-cols-3 gap-3">
              {COMORBIDITIES.map((c) => (
                <label key={c} className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    data-testid={`comorbidity-${c}`}
                    checked={form.comorbidities.includes(c)}
                    onCheckedChange={() => toggleComorbidity(c)}
                  />
                  <span>{c}</span>
                </label>
              ))}
            </div>
          </div>
          {formError ? (
            <div
              data-testid="enroll-error-message"
              className="col-span-2 text-sm text-clinical-critical bg-clinical-critical/10 border border-clinical-critical/30 rounded-md px-3 py-2"
            >
              {formError}
            </div>
          ) : null}
          <DialogFooter className="col-span-2">
            <Button
              type="submit" data-testid="submit-new-patient" disabled={submitting}
              className="bg-clinical-sage hover:bg-clinical-sageHover text-white"
            >
              {submitting ? "Saving…" : "Enroll patient"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  async function load() {
    try {
      const { data } = await api.get("/patients");
      setPatients(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function daysIn(admission) {
    if (!admission) return "—";
    const d = new Date(admission);
    if (isNaN(d.getTime())) return "—";
    const diffMs = Date.now() - d.getTime();
    return Math.max(1, Math.floor(diffMs / 86400000) + 1);
  }

  function downloadFile(path, filename) {
    const a = document.createElement("a");
    a.href = `${API}${path}`;
    a.target = "_blank";
    a.rel = "noopener";
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  
  return (
    <div className="min-h-screen bg-clinical-bg">
      <header className="border-b border-clinical-border bg-white">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="https://customer-assets.emergentagent.com/job_clinical-data-vault-2/artifacts/o4g66y7v_AICDSS.png"
              alt="SepsisWatch logo"
              data-testid="app-logo"
              className="w-10 h-10 rounded-md object-cover ring-1 ring-clinical-border"
            />
            <div>
              <div className="clinical-label">AICDSS</div>
              <div className="font-heading text-lg leading-none">SepsisWatch</div>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="user-menu-trigger" className="border-clinical-border">
                {user?.email}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{user?.name || user?.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {user?.role === "admin" && (
                <DropdownMenuItem
                  data-testid="open-audit-log"
                  onClick={() => navigate("/audit")}
                >
                  Audit trail
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={logout} data-testid="logout-button">
                <LogOut size={14} className="mr-2" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
          <div>
            <div className="clinical-label">Dashboard</div>
            <h1 className="font-heading text-4xl tracking-tight mt-2">All enrolled patients</h1>
            <p className="text-sm text-clinical-subtle mt-3 max-w-xl">
              {patients.length} record{patients.length === 1 ? "" : "s"}. Export the full
              relational dataset (patients, hourly logs, daily assessments, POCUS, outcomes)
              for downstream analysis.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {user?.role === "admin" && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  data-testid="export-csv-button" variant="outline"
                  className="border-clinical-sage text-clinical-sage hover:bg-clinical-sage hover:text-white"
                >
                  <Download size={16} className="mr-2" /> Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Choose export format</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  data-testid="export-xlsx-option"
                  onClick={() => downloadFile("/export/xlsx", "sepsiswatch_per_patient.xlsx")}
                >
                  <div>
                    <div className="font-medium">Excel · per-patient sheets</div>
                    <div className="text-xs text-clinical-subtle">
                      One sheet per Study_ID, hourly data sequential
                    </div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  data-testid="export-zip-option"
                  onClick={() => downloadFile("/export/zip", "icu_research_export.zip")}
                >
                  <div>
                    <div className="font-medium">Relational ZIP (CSV)</div>
                    <div className="text-xs text-clinical-subtle">
                      patients · hourly · daily · pocus · antibiotics · outcomes
                    </div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  data-testid="export-flat-option"
                  onClick={() => downloadFile("/export/flat", "icu_research_flat.csv")}
                >
                  <div>
                    <div className="font-medium">Flattened CSV</div>
                    <div className="text-xs text-clinical-subtle">
                      Single denormalised file
                    </div>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            )}
            <NewPatientDialog onCreated={load} />
          </div>
        </div>

        <div className="bg-white border border-clinical-border rounded-lg overflow-hidden">
          <Table data-testid="patients-table">
            <TableHeader>
              <TableRow className="bg-clinical-muted hover:bg-clinical-muted">
                <TableHead className="clinical-label w-[60px]">Status</TableHead>
                <TableHead className="clinical-label">Study ID</TableHead>
                <TableHead className="clinical-label">CR #</TableHead>
                <TableHead className="clinical-label">Bed</TableHead>
                <TableHead className="clinical-label">Age</TableHead>
                <TableHead className="clinical-label">Gender</TableHead>
                <TableHead className="clinical-label">Diagnosis</TableHead>
                <TableHead className="clinical-label">Comorbidities</TableHead>
                <TableHead className="clinical-label">ICU Day</TableHead>
                <TableHead className="clinical-label">ICU Outcome</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-10 text-clinical-subtle">Loading…</TableCell></TableRow>
              ) : patients.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-12 text-clinical-subtle">
                  No patients yet. Click "Enroll Patient" to add the first record.
                </TableCell></TableRow>
              ) : patients.map((p, i) => {
                const outcome = p.icu_outcome?.toLowerCase();
                const dotClass = outcome === "death" ? "death" : outcome === "recovered" ? "recovered" : outcome === "lama" ? "lama" : "icu";
                const dotLabel = outcome === "death" ? "Deceased" : outcome === "recovered" ? `Recovered${p.recovered_ward ? " · " + p.recovered_ward : ""}` : outcome === "lama" ? "Lama" :  "In ICU";
                const icuDays = p?.icu_days_stay ? p?.icu_days_stay : daysIn(p?.admission_time);
                return (
                <TableRow
                  key={p.study_id}
                  data-testid={`patient-row-${p.study_id}`}
                  className={i % 2 === 1 ? "bg-clinical-muted/40" : ""}
                >
                  <TableCell>
                    <span
                      className={`status-dot ${dotClass}`}
                      data-testid={`patient-status-${p.study_id}`}
                      data-status={dotClass}
                      title={dotLabel}
                    />
                  </TableCell>
                  <TableCell className="font-mono font-medium">{p.study_id}</TableCell>
                  <TableCell className="font-mono text-xs">{p.cr_number || "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{p.icu_bed_number || "—"}</TableCell>
                  <TableCell className="font-mono">{p.age}</TableCell>
                  <TableCell>{p.gender}</TableCell>
                  <TableCell className="max-w-xs truncate text-clinical-subtle">{p.admission_diagnosis || "—"}</TableCell>
                  <TableCell className="text-xs">{(p.comorbidities || []).join(", ") || "—"}</TableCell>
                  <TableCell className="font-mono">{icuDays}</TableCell>
                  <TableCell>{outcome || "—"}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      data-testid={`open-patient-${p.study_id}`}
                      onClick={() => navigate(`/patients/${encodeURIComponent(p.study_id)}`)}
                      className="text-clinical-sage hover:text-clinical-sageHover"
                    >
                      Open →
                    </Button>
                  </TableCell>
                </TableRow>
              );})}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
}
