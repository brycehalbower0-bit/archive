import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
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
import { Shield, Users, FileText, ArrowLeft, Loader2, Search, Filter, Settings2, Download } from "lucide-react";
import { api } from "@shared/routes";
import type { FeaturePermissionType } from "@shared/schema";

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

  const downloadBackup = async () => {
    toast({ title: "Preparing backup", description: "Your download will start shortly." });
    try {
      const res = await fetch('/api/admin/data-backup');
      if (!res.ok) {
        toast({ title: "Backup failed", description: "Server error — check logs.", variant: "destructive" });
        return;
      }
      const blob = await res.blob();
      const contentDisposition = res.headers.get('content-disposition') ?? '';
      const match = contentDisposition.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : 'tools-backup.zip';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast({ title: "Backup failed", description: "Could not reach the server.", variant: "destructive" });
    }
  };

  if (!user || (user.role !== "admin" && user.username !== "dev")) {
    return null;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Admin Panel</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={downloadBackup}>
            <Download className="h-4 w-4 mr-2" />
            Download full data backup
          </Button>
          <Button variant="outline" onClick={() => setLocation("/")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList>
          <TabsTrigger value="users">
            <Users className="h-4 w-4 mr-2" />
            Users
          </TabsTrigger>
          <TabsTrigger value="logs">
            <FileText className="h-4 w-4 mr-2" />
            Audit Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>Manage user roles and permissions</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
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
                        <TableCell className="font-medium">{u.username}</TableCell>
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
                        <TableCell className="space-y-2">
                          <Select
                            value={u.role}
                            onValueChange={(value) => updateUserRole(u.id, value as "admin" | "user" | "tester")}
                            disabled={u.id === user.id}
                          >
                            <SelectTrigger className="w-32 mb-2">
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
                            <Settings2 className="h-3 w-3 mr-1" />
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

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Audit Logs</CardTitle>
                  <CardDescription>System activity and user actions</CardDescription>
                </div>
                <Button variant="outline" onClick={loadAuditLogs} disabled={isLogsLoading}>
                  {isLogsLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Refresh"
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4 space-y-4 p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 mb-2">
                  <Filter className="h-4 w-4" />
                  <span className="font-medium">Filters</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="filter-user">User ID</Label>
                    <Input
                      id="filter-user"
                      type="number"
                      placeholder="Filter by user ID"
                      value={logFilterUserId}
                      onChange={(e) => setLogFilterUserId(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="filter-action">Action</Label>
                    <Input
                      id="filter-action"
                      placeholder="Filter by action (e.g., login, create)"
                      value={logFilterAction}
                      onChange={(e) => setLogFilterAction(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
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
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : (
                <div className="overflow-x-auto">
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
                          <TableCell colSpan={8} className="text-center text-muted-foreground">
                            No audit logs found
                          </TableCell>
                        </TableRow>
                      ) : (
                        auditLogs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="text-xs">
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
                            <TableCell className="max-w-xs truncate" title={log.details ? JSON.stringify(log.details) : ""}>
                              {log.details ? JSON.stringify(log.details) : "-"}
                            </TableCell>
                            <TableCell className="text-xs font-mono">{log.ipAddress || "-"}</TableCell>
                            <TableCell className="text-xs max-w-xs truncate" title={log.userAgent || ""}>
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
              <span className="font-semibold">{selectedUser?.username}</span>.
            </DialogDescription>
          </DialogHeader>
          {isPermissionsLoading || !selectedUser ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold mb-2">UI Styles</h3>
                <div className="space-y-2">
                  {["uiStyle:notebook", "uiStyle:magic-amber"].map((feature) => {
                    const key = feature as FeaturePermissionType;
                    const perm = userPermissions?.find((p) => p.feature === key);
                    const checked = perm?.granted ?? false;
                    return (
                      <label key={feature} className="flex items-center gap-2 text-sm">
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
                <h3 className="text-sm font-semibold mb-2">Tools</h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Tools are available by default. Uncheck to revoke access for this user.
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm">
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
                      <label key={feature} className="flex items-center gap-2">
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
