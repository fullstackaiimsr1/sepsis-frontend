import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ChevronLeft, RefreshCw } from "lucide-react";
import { toast } from "sonner";

const ACTION_COLORS = {
  create: "#4A5D4E",
  update: "#457B9D",
  modify: "#457B9D",
  delete: "#C25953",
  stop: "#D4A373",
};

export default function AuditLog() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studyIdFilter, setStudyIdFilter] = useState("");

  async function load() {
    setLoading(true);
    try {
      const params = studyIdFilter.trim() ? { study_id: studyIdFilter.trim() } : {};
      const { data } = await api.get("/audit-logs", { params });
      setRows(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line

  if (user && user.role && user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-clinical-bg p-6">
        <div className="bg-white border border-clinical-border rounded-lg p-8 max-w-md text-center">
          <h2 className="font-heading text-xl mb-2">Admin only</h2>
          <p className="text-sm text-clinical-subtle mb-5">
            The audit trail is restricted to administrators.
          </p>
          <Link to="/" data-testid="audit-back-home">
            <Button variant="outline" className="border-clinical-border">Back to dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-clinical-bg">
      <header className="border-b border-clinical-border bg-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4">
            <Link to="/" data-testid="back-to-dashboard">
              <Button variant="ghost" size="sm" className="text-clinical-subtle">
                <ChevronLeft size={16} className="mr-1" /> Dashboard
              </Button>
            </Link>
            <div className="border-l border-clinical-border pl-4">
              <div className="clinical-label">Admin</div>
              <div className="font-heading text-xl font-medium">Audit Trail</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Input
              data-testid="audit-filter-study-id"
              placeholder="Filter by Study ID…"
              value={studyIdFilter}
              onChange={(e) => setStudyIdFilter(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") load(); }}
              className="w-56"
            />
            <Button
              type="button"
              data-testid="audit-refresh"
              onClick={load}
              variant="outline"
              className="border-clinical-border"
            >
              <RefreshCw size={14} className="mr-2" /> Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-8 py-8">
        <div className="mb-4 text-sm text-clinical-subtle">
          {loading ? "Loading…" : `${rows.length} event${rows.length === 1 ? "" : "s"}`}
        </div>
        <div className="bg-white border border-clinical-border rounded-lg overflow-hidden">
          <Table data-testid="audit-table">
            <TableHeader>
              <TableRow className="bg-clinical-muted hover:bg-clinical-muted">
                <TableHead className="clinical-label">Timestamp</TableHead>
                <TableHead className="clinical-label">User</TableHead>
                <TableHead className="clinical-label">Role</TableHead>
                <TableHead className="clinical-label">Action</TableHead>
                <TableHead className="clinical-label">Entity</TableHead>
                <TableHead className="clinical-label">Study ID</TableHead>
                <TableHead className="clinical-label">Summary</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!loading && rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-clinical-subtle">
                    No audit events recorded yet.
                  </TableCell>
                </TableRow>
              ) : rows.map((r) => {
                const dt = r.timestamp ? new Date(r.timestamp) : null;
                const color = ACTION_COLORS[r.action] || "#5C5C5C";
                return (
                  <TableRow key={r.id} data-testid={`audit-row-${r.id}`}>
                    <TableCell className="font-mono text-xs">
                      {dt ? dt.toLocaleString([], { month: "short", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                    </TableCell>
                    <TableCell className="text-sm">{r.user_email}</TableCell>
                    <TableCell className="text-xs">
                      <span className="px-2 py-0.5 rounded-full uppercase tracking-wider text-[0.65rem] font-semibold bg-clinical-muted">
                        {r.user_role || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className="px-2 py-0.5 rounded-full uppercase tracking-wider text-[0.65rem] font-semibold"
                        style={{ background: color + "22", color }}
                      >
                        {r.action}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{r.entity_type}</TableCell>
                    <TableCell className="font-mono text-xs">{r.study_id || "—"}</TableCell>
                    <TableCell className="text-sm text-clinical-subtle">{r.summary || "—"}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
}
