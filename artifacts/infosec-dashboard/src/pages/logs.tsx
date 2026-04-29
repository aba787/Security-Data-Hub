import React from "react";
import { useLocation } from "wouter";
import { Shield, FileText, ArrowLeft, CheckCircle2, XCircle, AlertCircle, Lock } from "lucide-react";
import { useGetMe, getGetMeQueryKey, useGetSecurityLogs, getGetSecurityLogsQueryKey, useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

function LogStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "success":
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-bold bg-green-500/15 text-green-400 border border-green-500/30">
          <CheckCircle2 className="w-3 h-3" />SUCCESS
        </span>
      );
    case "failure":
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/30">
          <XCircle className="w-3 h-3" />FAILURE
        </span>
      );
    case "warning":
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
          <AlertCircle className="w-3 h-3" />WARNING
        </span>
      );
    case "locked":
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-bold bg-red-700/20 text-red-300 border border-red-700/30">
          <Lock className="w-3 h-3" />LOCKED
        </span>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default function LogsPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: me, isLoading: meLoading } = useGetMe({
    query: { queryKey: getGetMeQueryKey(), retry: false }
  });

  const { data: logs, isLoading: logsLoading } = useGetSecurityLogs({
    query: {
      queryKey: getGetSecurityLogsQueryKey(),
      enabled: me?.role === "admin"
    }
  });

  const logoutMutation = useLogout();

  React.useEffect(() => {
    if (!meLoading && !me) {
      setLocation("/login");
      return;
    }
    if (!meLoading && me && me.role !== "admin") {
      setLocation("/dashboard");
    }
  }, [meLoading, me, setLocation]);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.clear();
        setLocation("/login");
      }
    });
  };

  if (meLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Shield className="w-8 h-8 animate-pulse text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-primary/10 rounded-lg border border-primary/20">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <span className="font-bold font-mono text-lg text-primary tracking-tight">NEXUS<span className="text-foreground">SEC</span></span>
              <span className="hidden sm:inline text-muted-foreground text-xs font-mono ml-2">/ Security Logs</span>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setLocation("/dashboard")} data-testid="button-back-dashboard">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Dashboard
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout} disabled={logoutMutation.isPending} data-testid="button-logout">
                <span className="text-sm">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold font-mono text-foreground flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" />
            Security Event Logs
          </h1>
          <p className="text-muted-foreground text-sm mt-1">All authentication events, suspicious actions, and account lockouts</p>
        </div>

        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border">
            <CardTitle className="font-mono text-base flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Live Security Feed
              {logs && <span className="text-muted-foreground text-sm font-normal">({logs.length} events)</span>}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {logsLoading ? (
              <div className="p-6 space-y-3">
                {[1,2,3,4,5,6,7,8].map(i => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table data-testid="table-logs">
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="font-mono text-xs uppercase text-muted-foreground">Timestamp</TableHead>
                      <TableHead className="font-mono text-xs uppercase text-muted-foreground">User</TableHead>
                      <TableHead className="font-mono text-xs uppercase text-muted-foreground">Action</TableHead>
                      <TableHead className="font-mono text-xs uppercase text-muted-foreground">Status</TableHead>
                      <TableHead className="font-mono text-xs uppercase text-muted-foreground">IP Address</TableHead>
                      <TableHead className="font-mono text-xs uppercase text-muted-foreground">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs?.map((log) => (
                      <TableRow key={log.id} className="border-border hover:bg-muted/30" data-testid={`row-log-${log.id}`}>
                        <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString()}
                        </TableCell>
                        <TableCell className="font-mono font-medium">{log.username}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{log.action}</TableCell>
                        <TableCell><LogStatusBadge status={log.status} /></TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{log.ipAddress}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[250px] truncate">{log.details ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                    {logs?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                          No security events recorded yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
