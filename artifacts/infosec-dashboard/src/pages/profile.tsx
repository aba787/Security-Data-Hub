import React from "react";
import { useLocation } from "wouter";
import { Shield, User, Activity, ArrowLeft, Lock, LogOut } from "lucide-react";
import { useGetMe, getGetMeQueryKey, useGetMyProfile, getGetMyProfileQueryKey, useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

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

export default function ProfilePage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: me, isLoading: meLoading } = useGetMe({
    query: { queryKey: getGetMeQueryKey(), retry: false }
  });

  const { data: profile, isLoading: profileLoading } = useGetMyProfile({
    query: { queryKey: getGetMyProfileQueryKey(), enabled: !!me }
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
              <span className="hidden sm:inline text-muted-foreground text-xs font-mono ml-2">/ My Profile</span>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setLocation("/dashboard")} data-testid="button-back-dashboard">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Dashboard
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout} disabled={logoutMutation.isPending} data-testid="button-logout">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-mono text-foreground flex items-center gap-2">
            <User className="w-6 h-6 text-primary" />
            Security Profile
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Your account security status and activity summary</p>
        </div>

        {profileLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : profile ? (
          <>
            {/* Account header */}
            <Card className="border-border bg-card">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <User className="w-7 h-7 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold font-mono text-foreground" data-testid="text-username">{profile.username}</h2>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="font-mono text-xs uppercase">{profile.role}</Badge>
                      {profile.isLocked ? (
                        <Badge variant="destructive" className="font-mono text-xs">
                          <Lock className="w-3 h-3 mr-1" />
                          ACCOUNT LOCKED
                        </Badge>
                      ) : (
                        <Badge className="font-mono text-xs bg-green-500/15 text-green-400 border border-green-500/30">
                          <Activity className="w-3 h-3 mr-1" />
                          ACTIVE
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="ml-auto">
                    <AnomalyBadge label={profile.anomalyStatus} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Profile details */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="font-mono text-base">Activity Details</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <dl className="space-y-5">
                  <div className="flex items-start justify-between py-3 border-b border-border">
                    <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Recent Activity</dt>
                    <dd className="font-mono text-sm text-foreground" data-testid="text-activity">{profile.activity}</dd>
                  </div>
                  <div className="flex items-start justify-between py-3 border-b border-border">
                    <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Data Downloaded</dt>
                    <dd className={`font-mono text-sm font-medium ${profile.downloadSize > 1000 ? "text-amber-400" : "text-foreground"}`} data-testid="text-download">
                      {profile.downloadSize.toLocaleString()} MB
                    </dd>
                  </div>
                  <div className="flex items-start justify-between py-3 border-b border-border">
                    <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Failed Login Attempts</dt>
                    <dd className={`font-mono text-sm font-bold ${profile.failedAttempts >= 3 ? "text-destructive" : profile.failedAttempts > 0 ? "text-amber-400" : "text-foreground"}`} data-testid="text-failed-attempts">
                      {profile.failedAttempts} {profile.failedAttempts >= 3 && <span className="text-xs font-normal text-muted-foreground">(account locked)</span>}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between py-3">
                    <dt className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Last Login</dt>
                    <dd className="font-mono text-sm text-foreground" data-testid="text-last-login">
                      {profile.lastLogin ? new Date(profile.lastLogin).toLocaleString() : "Not recorded"}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            {/* Threat notice for suspicious users */}
            {profile.anomalyStatus === "Suspicious" && (
              <Card className="border-amber-500/30 bg-amber-500/5">
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 flex-shrink-0 animate-pulse" />
                  <div>
                    <p className="text-sm font-bold text-amber-400 font-mono">ANOMALY DETECTED</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your account activity has been flagged as unusual by the security system. This may be due to high data transfer volume or multiple failed login attempts. Please contact your security administrator if you believe this is an error.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <Card className="border-border bg-card">
            <CardContent className="p-12 text-center text-muted-foreground">
              Profile data unavailable.
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
