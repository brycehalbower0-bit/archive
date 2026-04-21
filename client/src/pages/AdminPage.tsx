import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation, Redirect } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield, Users, FileText, ArrowLeft, Loader2, Search, Filter, Settings2 } from "lucide-react";
import { api } from "@shared/routes";
import type { FeaturePermissionType } from "@shared/schema";
import "./AdminPage.css";

interface User {
  id: number;
  username: string;
  email?: string;
  role: "admin" | "user" | "tester";
  createdAt: string;
}

interface AuditLog {
  id: number;
  userId: number;
  action: string;
  resource: string;
  resourceId?: number;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

interface FeaturePermission {
  id: number;
  userId: number;
  feature: FeaturePermissionType;
  granted: boolean;
  grantedBy: number;
  grantedAt: string;
  createdAt: string;
  updatedAt: string;
}

import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function AdminPage() {
  useDocumentTitle("Admin");
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLogsLoading, setIsLogsLoading] = useState(false);
  const [logFilterUserId, setLogFilterUserId] = useState<string>("");
  const [logFilterAction, setLogFilterAction] = useState<string>("");
  const [logLimit, setLogLimit] = useState<number>(100);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isPermissionsOpen, setIsPermissionsOpen] = useState(false);
  const [userPermissions, setUserPermissions] = useState<FeaturePermission[] | null>(null);
  const [isPermissionsLoading, setIsPermissionsLoading] = useState(false);

  useEffect(() => {
    if (!user || (user.role !== "admin" && user.username !== "dev")) {
      setLocation("/");
      return;
    }
    loadUsers();
    loadAuditLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, setLocation]);

  const loadUsers = async () => {
    try {
      const res = await apiRequest("GET", "/api/admin/users");
      if (!res.ok) throw new Error("Failed to load users");
      const data = await res.json();
      setUsers(data);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to load users",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadAuditLogs = async () => {
    setIsLogsLoading(true);
    try {
      const params = new URLSearchParams();
      if (logFilterUserId) params.append("userId", logFilterUserId);
      if (logFilterAction) params.append("action", logFilterAction);
      params.append("limit", logLimit.toString());
      
      const res = await apiRequest("GET", `/api/admin/audit-logs?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load audit logs");
      const data = await res.json();
      setAuditLogs(data);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to load audit logs",
        variant: "destructive",
      });
    } finally {
      setIsLogsLoading(false);
    }
  };

  useEffect(() => {
    if (user && (user.role === "admin" || user.username === "dev")) {
      loadAuditLogs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logFilterUserId, logFilterAction, logLimit]);

  const updateUserRole = async (userId: number, newRole: "admin" | "user" | "tester") => {
    try {
      const res = await apiRequest("PUT", `/api/admin/users/${userId}/role`, { role: newRole });
      if (!res.ok) throw new Error("Failed to update user role");
      
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
      toast({
        title: "Success",
        description: "User role updated successfully",
      });
      await loadAuditLogs(); // Refresh audit logs
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to update user role",
        variant: "destructive",
      });
    }
  };

  const openPermissions = async (targetUser: User) => {
    try {
      setIsPermissionsLoading(true);
      setSelectedUser(targetUser);
      setIsPermissionsOpen(true);
      const res = await apiRequest(api.permissions.adminGetForUser.method, api.permissions.adminGetForUser.path.replace(":id", String(targetUser.id)));
      if (!res.ok) throw new Error("Failed to load permissions");
      const data = (await res.json()) as FeaturePermission[];
      setUserPermissions(data);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to load permissions",
        variant: "destructive",
      });
    } finally {
      setIsPermissionsLoading(false);
    }
  };

  if (!user || (user.role !== "admin" && user.username !== "dev")) {
    return <Redirect to="/" />;
  }

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <div className="admin-page__header-left">
          <Shield className="icon-md admin-page__header-icon" />
          <h1 className="admin-page__title">Admin Panel</h1>
        </div>
        <Button variant="outline" onClick={() => setLocation("/")}>
          <ArrowLeft className="icon-xs" />
          Back to Dashboard
        </Button>
      </div>

      <Tabs defaultValue="users" className="admin-page__tabs">
        <TabsList>
          <TabsTrigger value="users">
            <Users className="icon-xs" />
            Users
          </TabsTrigger>
          <TabsTrigger value="logs">
            <FileText className="icon-xs" />
            Audit Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>Manage user roles and permissions</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="admin-page__spinner-center">
                  <Loader2 className="icon-md admin-page__spinner" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Username</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell>{u.id}</TableCell>
                        <TableCell className="admin-page__name-cell">{u.username}</TableCell>
                        <TableCell>{u.email || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={
                            u.role === "admin" ? "default" : 
                            u.role === "tester" ? "outline" : 
                            "secondary"
                          }>
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(u.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="admin-page__cell--actions">
                          <Select
                            value={u.role}
                            onValueChange={(value) => updateUserRole(u.id, value as "admin" | "user" | "tester")}
                            disabled={u.id === user.id}
                          >
                            <SelectTrigger className="admin-page__role-select">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="tester">Tester</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openPermissions(u)}
                          >
                            <Settings2 className="icon-2xs" />
                            Permissions
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card>
            <CardHeader>
              <div className="admin-page__header">
                <div>
                  <CardTitle>Audit Logs</CardTitle>
                  <CardDescription>System activity and user actions</CardDescription>
                </div>
                <Button variant="outline" onClick={loadAuditLogs} disabled={isLogsLoading}>
                  {isLogsLoading ? (
                    <Loader2 className="admin-page__btn-spinner" />
                  ) : (
                    "Refresh"
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="admin-page__filter-panel">
                <div className="admin-page__filter-heading">
                  <Filter className="icon-xs" />
                  <span>Filters</span>
                </div>
                <div className="admin-page__filter-grid">
                  <div className="admin-page__filter-field">
                    <Label htmlFor="filter-user">User ID</Label>
                    <Input
                      id="filter-user"
                      type="number"
                      placeholder="Filter by user ID"
                      value={logFilterUserId}
                      onChange={(e) => setLogFilterUserId(e.target.value)}
                    />
                  </div>
                  <div className="admin-page__filter-field">
                    <Label htmlFor="filter-action">Action</Label>
                    <Input
                      id="filter-action"
                      placeholder="Filter by action (e.g., login, create)"
                      value={logFilterAction}
                      onChange={(e) => setLogFilterAction(e.target.value)}
                    />
                  </div>
                  <div className="admin-page__filter-field">
                    <Label htmlFor="filter-limit">Limit</Label>
                    <Input
                      id="filter-limit"
                      type="number"
                      min="1"
                      max="1000"
                      placeholder="Number of logs"
                      value={logLimit}
                      onChange={(e) => setLogLimit(Number(e.target.value) || 100)}
                    />
                  </div>
                </div>
                {(logFilterUserId || logFilterAction) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setLogFilterUserId("");
                      setLogFilterAction("");
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
              {isLogsLoading && auditLogs.length === 0 ? (
                <div className="admin-page__spinner-center">
                  <Loader2 className="icon-md admin-page__spinner" />
                </div>
              ) : (
                <div className="admin-page__table-scroll">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time</TableHead>
                        <TableHead>User ID</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Resource</TableHead>
                        <TableHead>Resource ID</TableHead>
                        <TableHead>Details</TableHead>
                        <TableHead>IP Address</TableHead>
                        <TableHead>User Agent</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="admin-page__cell--muted">
                            No audit logs found
                          </TableCell>
                        </TableRow>
                      ) : (
                        auditLogs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="admin-page__xs-cell">
                              {new Date(log.createdAt).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{log.userId || 0}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{log.action}</Badge>
                            </TableCell>
                            <TableCell>{log.resource}</TableCell>
                            <TableCell>{log.resourceId || "-"}</TableCell>
                            <TableCell className="admin-page__truncate-cell" title={log.details ? JSON.stringify(log.details) : ""}>
                              {log.details ? JSON.stringify(log.details) : "-"}
                            </TableCell>
                            <TableCell className="admin-page__cell--mono">{log.ipAddress || "-"}</TableCell>
                            <TableCell className="admin-page__xs-cell admin-page__truncate-cell" title={log.userAgent || ""}>
                              {log.userAgent || "-"}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Permissions Dialog */}
      <Dialog open={isPermissionsOpen} onOpenChange={(open) => {
        setIsPermissionsOpen(open);
        if (!open) {
          setSelectedUser(null);
          setUserPermissions(null);
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Permissions</DialogTitle>
            <DialogDescription>
              Configure access to styles, features, and tools for{" "}
              <span className="admin-page__username--semibold">{selectedUser?.username}</span>.
            </DialogDescription>
          </DialogHeader>
          {isPermissionsLoading || !selectedUser ? (
            <div className="admin-page__spinner-center">
              <Loader2 className="icon-md admin-page__spinner" />
            </div>
          ) : (
            <div className="admin-page__permissions-body">
              <div>
                <h3 className="admin-page__permissions-section-title">UI Styles</h3>
                <div className="admin-page__permissions-list">
                  {["uiStyle:notebook", "uiStyle:magic-amber"].map((feature) => {
                    const key = feature as FeaturePermissionType;
                    const perm = userPermissions?.find((p) => p.feature === key);
                    const checked = perm?.granted ?? false;
                    return (
                      <label key={feature} className="admin-page__permissions-label">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={async (value) => {
                            const updated = await apiRequest(
                              api.permissions.adminUpdateForUser.method,
                              api.permissions.adminUpdateForUser.path.replace(":id", String(selectedUser.id)),
                              { permissions: { [key]: !!value } }
                            );
                            if (updated.ok) {
                              const data = await updated.json() as FeaturePermission[];
                              setUserPermissions(data);
                            }
                          }}
                        />
                        <span>{feature === "uiStyle:notebook" ? "Notebook" : "Magic Amber"}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="admin-page__permissions-section-title">Tools</h3>
                <p className="admin-page__permissions-hint">
                  Tools are available by default. Uncheck to revoke access for this user.
                </p>
                <div className="admin-page__permissions-tools-grid">
                  {([
                    ["tool:inventory", "Inventory"],
                    ["tool:budget", "Budget"],
                    ["tool:calendar", "Calendar"],
                    ["tool:todo", "To-Do"],
                    ["tool:wordle", "Wordle"],
                    ["tool:sudoku", "Sudoku"],
                    ["tool:crossword", "Crossword"],
                    ["tool:wordsearch", "Word Search"],
                    ["tool:mathpuzzle", "Math Puzzle"],
                    ["tool:memorygame", "Memory Game"],
                    ["tool:minesweeper", "Minesweeper"],
                    ["tool:funnies", "Funnie's Movie List"],
                    ["tool:library", "Library"],
                  ] as [FeaturePermissionType, string][]).map(([feature, label]) => {
                    const perm = userPermissions?.find((p) => p.feature === feature);
                    const checked = perm ? perm.granted : true; // default allowed
                    return (
                      <label key={feature} className="admin-page__permissions-tool-label">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={async (value) => {
                            const updated = await apiRequest(
                              api.permissions.adminUpdateForUser.method,
                              api.permissions.adminUpdateForUser.path.replace(":id", String(selectedUser.id)),
                              { permissions: { [feature]: !!value } }
                            );
                            if (updated.ok) {
                              const data = await updated.json() as FeaturePermission[];
                              setUserPermissions(data);
                            }
                          }}
                        />
                        <span>{label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
