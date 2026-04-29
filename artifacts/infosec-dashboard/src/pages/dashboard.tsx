import React from "react";
import { useLocation } from "wouter";
import { Shield, Users, Lock, AlertTriangle, Activity, LogOut, FileText, User } from "lucide-react";
import { useGetMe, getGetMeQueryKey, useGetUsers, getGetUsersQueryKey, useGetUserStats, getGetUserStatsQueryKey, useGetAnomalyResults, getGetAnomalyResultsQueryKey, useLogout, useGetMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

function StatCard({ title, value, icon: Icon, color }: { title: string; value: number | undefined; icon: React.ElementType; color: string }) {
  return (
    <Card className="border-border bg-card" data-testid={`card-stat-${title.toLowerCase().replace(/\s/g, "-")}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-mono uppercase tracking-wider">{title}</p>
            {value === undefined ? (
              <Skeleton className="h-8 w-16 mt-1" />
            ) : (
              <p className="text-3xl font-bold text-foreground mt-1">{value}</p>
            )}
          </div>
          <div className={`p-3 rounded-lg ${color}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AnomalyBadge({ label }: { label: string }) {
  if (label === "Suspicious") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/30" data-testid="badge-suspicious">
        🟥 Suspicious
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-green-500/15 text-green-400 border border-green-500/30" data-testid="badge-normal">
      🟩 Normal
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Locked" || status === "locked") {
    return <Badge variant="destructive" className="font-mono text-xs">LOCKED</Badge>;
  }
  if (status === "Suspicious") {
    return <Badge className="font-mono text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30">SUSPICIOUS</Badge>;
  }
  return <Badge className="font-mono text-xs bg-green-500/20 text-green-400 border border-green-500/30">NORMAL</Badge>;
}

export default function DashboardPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: me, isLoading: meLoading } = useGetMe({
    query: { queryKey: getGetMeQueryKey(), retry: false }
  });

  const { data: stats, isLoading: statsLoading } = useGetUserStats({
    query: { queryKey: getGetUserStatsQueryKey(), enabled: me?.role === "admin" }
  });

  const { data: users, isLoading: usersLoading } = useGetUsers({
    query: { queryKey: getGetUsersQueryKey(), enabled: me?.role === "admin" }
  });

  const { data: anomalyResults } = useGetAnomalyResults({
    query: { queryKey: getGetAnomalyResultsQueryKey(), enabled: me?.role === "admin" }
  });

  const { data: myProfile, isLoading: profileLoading } = useGetMyProfile({
    query: { queryKey: getGetMyProfileQueryKey(), enabled: !!me && me.role === "employee" }
  });

  const logoutMutation = useLogout();

  React.useEffect(() => {
    if (!meLoading && !me) {
      setLocation("/login");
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

  if (!me) return null;

  const getAnomalyForUser = (username: string) => {
    return anomalyResults?.find(r => r.username === username);
  };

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
              <span className="hidden sm:inline text-muted-foreground text-xs font-mono ml-2">/ Security Dashboard</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-sm text-muted-foreground font-mono hidden sm:inline">{me.username}</span>
                <Badge variant="outline" className="font-mono text-xs uppercase hidden sm:inline-flex">{me.role}</Badge>
              </div>
              {me.role === "admin" && (
                <Button variant="ghost" size="sm" onClick={() => setLocation("/logs")} data-testid="link-logs">
                  <FileText className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Security Logs</span>
                </Button>
              )}
              {me.role === "employee" && (
                <Button variant="ghost" size="sm" onClick={() => setLocation("/profile")} data-testid="link-profile">
                  <User className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">My Profile</span>
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={handleLogout} disabled={logoutMutation.isPending} data-testid="button-logout">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Admin Dashboard */}
        {me.role === "admin" && (
          <>
            <div>
              <h1 className="text-2xl font-bold font-mono text-foreground">Security Operations Center</h1>
              <p className="text-muted-foreground text-sm mt-1">System-wide monitoring and threat analysis</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard title="Total Users" value={stats?.totalUsers} icon={Users} color="bg-primary/10 text-primary" />
              <StatCard title="Locked Accounts" value={stats?.lockedAccounts} icon={Lock} color="bg-destructive/10 text-destructive" />
              <StatCard title="Suspicious" value={stats?.suspiciousUsers} icon={AlertTriangle} color="bg-amber-500/10 text-amber-400" />
              <StatCard title="Normal" value={stats?.normalUsers} icon={Activity} color="bg-green-500/10 text-green-400" />
              <StatCard title="Recent Logins" value={stats?.recentLogins} icon={Shield} color="bg-blue-500/10 text-blue-400" />
            </div>

            {/* User Activity Table */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="font-mono text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  User Activity Monitor
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {usersLoading ? (
                  <div className="p-6 space-y-3">
                    {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-10 w-full" />)}
                  </div>
                ) : (
                  <Table data-testid="table-users">
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground">User</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground">Role</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground">Activity</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground text-right">Downloads (MB)</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground text-right">Failed Attempts</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground">Account Status</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground">Anomaly Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users?.map((user) => {
                        const anomaly = getAnomalyForUser(user.username);
                        return (
                          <TableRow key={user.id} className="border-border hover:bg-muted/30" data-testid={`row-user-${user.id}`}>
                            <TableCell className="font-mono font-medium">{user.username}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="font-mono text-xs uppercase">
                                {user.role}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">{user.activity}</TableCell>
                            <TableCell className="text-right font-mono text-sm">
                              <span className={user.downloadSize > 1000 ? "text-amber-400 font-bold" : "text-foreground"}>
                                {user.downloadSize.toLocaleString()}
                              </span>
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm">
                              <span className={user.failedAttempts >= 3 ? "text-destructive font-bold" : user.failedAttempts > 0 ? "text-amber-400" : "text-foreground"}>
                                {user.failedAttempts}
                              </span>
                            </TableCell>
                            <TableCell>
                              {user.isLocked ? (
                                <Badge variant="destructive" className="font-mono text-xs">
                                  <Lock className="w-3 h-3 mr-1" />
                                  LOCKED
                                </Badge>
                              ) : (
                                <Badge className="font-mono text-xs bg-green-500/15 text-green-400 border border-green-500/30">ACTIVE</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <AnomalyBadge label={anomaly?.label ?? user.anomalyStatus} />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {/* Anomaly Detection Results */}
            {anomalyResults && anomalyResults.length > 0 && (
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <CardTitle className="font-mono text-base flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Isolation Forest — Anomaly Detection Results
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table data-testid="table-anomaly">
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground">User</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground text-right">Download (MB)</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground text-right">Failed Attempts</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground text-right">Anomaly Score</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground text-right">Prediction</TableHead>
                        <TableHead className="font-mono text-xs uppercase text-muted-foreground">Classification</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {anomalyResults.map((result) => (
                        <TableRow key={result.userId} className="border-border hover:bg-muted/30" data-testid={`row-anomaly-${result.userId}`}>
                          <TableCell className="font-mono font-medium">{result.username}</TableCell>
                          <TableCell className="text-right font-mono text-sm">{result.downloadSize.toLocaleString()}</TableCell>
                          <TableCell className="text-right font-mono text-sm">{result.failedAttempts}</TableCell>
                          <TableCell className="text-right font-mono text-sm text-muted-foreground">{result.anomalyScore.toFixed(3)}</TableCell>
                          <TableCell className="text-right font-mono text-sm">
                            <span className={result.prediction === -1 ? "text-red-400 font-bold" : "text-green-400"}>
                              {result.prediction === -1 ? "-1" : "+1"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <AnomalyBadge label={result.label} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* Employee Dashboard — shows own data */}
        {me.role === "employee" && (
          <>
            <div>
              <h1 className="text-2xl font-bold font-mono text-foreground">My Security Profile</h1>
              <p className="text-muted-foreground text-sm mt-1">Your account activity and security status</p>
            </div>

            {profileLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : myProfile ? (
              <div className="grid gap-6">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Card className="border-border bg-card">
                    <CardContent className="p-6">
                      <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Account Status</p>
                      <div className="mt-3">
                        {myProfile.isLocked ? (
                          <div className="flex items-center gap-2 text-destructive">
                            <Lock className="w-5 h-5" />
                            <span className="font-bold font-mono">ACCOUNT LOCKED</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-green-400">
                            <Activity className="w-5 h-5" />
                            <span className="font-bold font-mono">ACTIVE</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-border bg-card">
                    <CardContent className="p-6">
                      <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Security Classification</p>
                      <div className="mt-3">
                        <AnomalyBadge label={myProfile.anomalyStatus} />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="border-border bg-card">
                  <CardHeader className="border-b border-border">
                    <CardTitle className="font-mono text-base">Activity Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <dl className="grid grid-cols-2 gap-x-8 gap-y-4">
                      <div>
                        <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Username</dt>
                        <dd className="mt-1 font-mono font-medium text-foreground" data-testid="text-username">{myProfile.username}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Role</dt>
                        <dd className="mt-1 font-mono font-medium text-foreground uppercase" data-testid="text-role">{myProfile.role}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Recent Activity</dt>
                        <dd className="mt-1 font-mono font-medium text-foreground" data-testid="text-activity">{myProfile.activity}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Data Downloaded</dt>
                        <dd className="mt-1 font-mono font-medium text-foreground" data-testid="text-download">{myProfile.downloadSize.toLocaleString()} MB</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Failed Login Attempts</dt>
                        <dd className={`mt-1 font-mono font-medium ${myProfile.failedAttempts >= 3 ? "text-destructive" : myProfile.failedAttempts > 0 ? "text-amber-400" : "text-foreground"}`} data-testid="text-failed-attempts">
                          {myProfile.failedAttempts}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Last Login</dt>
                        <dd className="mt-1 font-mono font-medium text-foreground" data-testid="text-last-login">
                          {myProfile.lastLogin ? new Date(myProfile.lastLogin).toLocaleString() : "—"}
                        </dd>
                      </div>
                    </dl>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
