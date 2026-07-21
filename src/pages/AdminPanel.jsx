import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ChevronLeft, LogOut, Search, Users, ClipboardList, RefreshCw } from "lucide-react";

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [usersList, setUsersList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  async function loadUsers() {
    setLoadingUsers(true);
    try {
      const { data } = await api.get("/admin/users");
      setUsersList(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoadingUsers(false);
    }
  }

  async function loadLogs() {
    setLoadingLogs(true);
    try {
      const { data } = await api.get("/admin/audit-logs");
      setAuditLogs(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoadingLogs(false);
    }
  }

  useEffect(() => {
    loadUsers();
    loadLogs();
  }, []);

  function formatDateTime(isoString) {
    if (!isoString) return "—";
    const d = new Date(isoString);
    return isNaN(d.getTime()) ? "—" : d.toLocaleString();
  }

  // Get Action Badge Styles
  function getActionBadge(action) {
    const act = action || "";
    if (act.startsWith("CREATE_")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">
          {action}
        </span>
      );
    } else if (act.startsWith("DELETE_")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800">
          {action}
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800">
          {action}
        </span>
      );
    }
  }

  // Filter logs based on search and action type
  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      (log.user_email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.target_id || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details || "").toLowerCase().includes(searchTerm.toLowerCase());

    if (actionFilter === "all") return matchesSearch;
    if (actionFilter === "create") return matchesSearch && log.action.startsWith("CREATE_");
    if (actionFilter === "update") return matchesSearch && log.action.startsWith("UPDATE_") || log.action.startsWith("MODIFY_");
    if (actionFilter === "delete") return matchesSearch && log.action.startsWith("DELETE_") || log.action.startsWith("STOP_");
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-clinical-bg">
      {/* Header */}
      <header className="border-b border-clinical-border bg-white">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="https://customer-assets.emergentagent.com/job_clinical-data-vault-2/artifacts/o4g66y7v_AICDSS.png"
              alt="SepsisWatch logo"
              data-testid="admin-logo"
              className="w-10 h-10 rounded-md object-cover ring-1 ring-clinical-border"
            />
            <div>
              <div className="clinical-label">AICDSS Admin</div>
              <div className="font-heading text-lg leading-none">SepsisWatch Control Center</div>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="admin-user-menu-trigger" className="border-clinical-border">
                {user?.email}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{user?.name || user?.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} data-testid="admin-logout-button">
                <LogOut size={14} className="mr-2" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 md:px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link to="/" data-testid="back-to-dashboard-admin">
              <Button variant="ghost" size="sm" className="text-clinical-subtle mb-3 p-0 hover:bg-transparent">
                <ChevronLeft size={16} className="mr-1" /> Back to Patient Logs
              </Button>
            </Link>
            <h1 className="font-heading text-4xl tracking-tight">System Admin Panel</h1>
            <p className="text-sm text-clinical-subtle mt-2">
              Manage clinical team accounts and trace all data updates in the ICU database.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadUsers();
                loadLogs();
                toast.success("Data refreshed");
              }}
              data-testid="admin-refresh-button"
              className="border-clinical-border text-clinical-subtle"
            >
              <RefreshCw size={14} className="mr-1.5" /> Refresh
            </Button>
          </div>
        </div>

        {/* Tab layout */}
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="bg-white border border-clinical-border p-1 h-auto mb-6">
            <TabsTrigger value="users" data-testid="tab-admin-users" className="data-[state=active]:bg-clinical-sage data-[state=active]:text-white px-4 py-2">
              <Users size={16} className="mr-2" /> Clinical Team ({usersList.length})
            </TabsTrigger>
            <TabsTrigger value="logs" data-testid="tab-admin-logs" className="data-[state=active]:bg-clinical-sage data-[state=active]:text-white px-4 py-2">
              <ClipboardList size={16} className="mr-2" /> Audit Trail Report ({auditLogs.length})
            </TabsTrigger>
          </TabsList>

          {/* Clinical Team Users Tab */}
          <TabsContent value="users">
            <div className="bg-white border border-clinical-border rounded-lg overflow-hidden">
              <Table data-testid="admin-users-table">
                <TableHeader>
                  <TableRow className="bg-clinical-muted hover:bg-clinical-muted">
                    <TableHead className="clinical-label">Name</TableHead>
                    <TableHead className="clinical-label">Email</TableHead>
                    <TableHead className="clinical-label">Role</TableHead>
                    <TableHead className="clinical-label">Registration Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingUsers ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-10 text-clinical-subtle">
                        Loading clinical team details…
                      </TableCell>
                    </TableRow>
                  ) : usersList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-12 text-clinical-subtle">
                        No team accounts found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    usersList.map((u) => (
                      <TableRow key={u.id} data-testid={`user-row-${u.email}`}>
                        <TableCell className="font-semibold text-clinical-text">{u.name || "—"}</TableCell>
                        <TableCell className="font-mono text-sm">{u.email}</TableCell>
                        <TableCell>
                          {u.role === "admin" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-clinical-sage/20 text-clinical-sage">
                              Admin
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700">
                              User
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{formatDateTime(u.created_at)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* Audit Logs Tab */}
          <TabsContent value="logs">
            {/* Filters Section */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
              <div className="relative w-full md:max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-clinical-subtle" size={16} />
                <Input
                  type="text"
                  data-testid="admin-search-input"
                  placeholder="Filter logs by email, target ID, or action..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 border-clinical-border bg-white"
                />
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto">
                <span className="text-xs font-semibold text-clinical-subtle uppercase tracking-wider whitespace-nowrap">
                  Filter Category:
                </span>
                <Select value={actionFilter} onValueChange={setActionFilter}>
                  <SelectTrigger data-testid="admin-action-select" className="w-[180px] bg-white border-clinical-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Events</SelectItem>
                    <SelectItem value="create">Creations</SelectItem>
                    <SelectItem value="update">Updates / Edits</SelectItem>
                    <SelectItem value="delete">Deletions / Stops</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Audit Logs Table */}
            <div className="bg-white border border-clinical-border rounded-lg overflow-hidden">
              <Table data-testid="admin-audit-table">
                <TableHeader>
                  <TableRow className="bg-clinical-muted hover:bg-clinical-muted">
                    <TableHead className="clinical-label w-[180px]">Timestamp</TableHead>
                    <TableHead className="clinical-label w-[220px]">User Email</TableHead>
                    <TableHead className="clinical-label w-[180px]">Action</TableHead>
                    <TableHead className="clinical-label w-[140px]">Target ID</TableHead>
                    <TableHead className="clinical-label">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingLogs ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-10 text-clinical-subtle">
                        Loading database audit trail…
                      </TableCell>
                    </TableRow>
                  ) : filteredLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-12 text-clinical-subtle">
                        No audit matches found for the filter criteria.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLogs.map((log) => (
                      <TableRow key={log.id} data-testid={`audit-row-${log.id}`}>
                        <TableCell className="font-mono text-xs text-clinical-subtle">
                          {formatDateTime(log.timestamp)}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{log.user_email || "—"}</TableCell>
                        <TableCell>{getActionBadge(log.action)}</TableCell>
                        <TableCell className="font-mono text-xs font-semibold">{log.target_id || "—"}</TableCell>
                        <TableCell className="text-sm text-clinical-subtle max-w-sm truncate" title={log.details}>
                          {log.details || "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
