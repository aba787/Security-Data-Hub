import React from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Shield, Lock, AlertCircle } from "lucide-react";
import { useLogin, useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isLocked, setIsLocked] = React.useState(false);
  const [failedAttempts, setFailedAttempts] = React.useState(0);

  const { data: user, isLoading: isCheckingAuth } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      retry: false
    }
  });

  React.useEffect(() => {
    if (!isCheckingAuth && user) {
      setLocation("/dashboard");
    }
  }, [isCheckingAuth, user, setLocation]);

  const loginMutation = useLogin();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    setErrorMsg(null);
    loginMutation.mutate(
      { data: values },
      {
        onSuccess: (data) => {
          if (data.user.isLocked) {
            setIsLocked(true);
          } else {
            queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
            setLocation("/dashboard");
          }
        },
        onError: (error: any) => {
          const errorCode: string = error?.data?.error ?? "";
          const errorMessage: string = error?.data?.message ?? "Invalid username or password";
          if (errorCode === "AccountLocked" || errorMessage.toLowerCase().includes("locked")) {
            setIsLocked(true);
          } else {
            setErrorMsg(errorMessage);
            setFailedAttempts(prev => prev + 1);
          }
        },
      }
    );
  };

  if (isCheckingAuth) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Shield className="w-8 h-8 animate-pulse text-primary" /></div>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/20 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[100px]" />
      </div>

      <div className="w-full max-w-md z-10 space-y-6">
        <div className="flex flex-col items-center justify-center text-center space-y-2 mb-8">
          <div className="p-3 bg-card border border-border rounded-xl shadow-lg">
            <Shield className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-3xl font-bold font-mono tracking-tight text-primary mt-4">NEXUS<span className="text-foreground">SEC</span></h1>
          <p className="text-muted-foreground text-sm">Enterprise Security Operations</p>
        </div>

        {isLocked && (
          <Alert variant="destructive" className="border-destructive/50 bg-destructive/10 text-destructive" data-testid="alert-locked">
            <Lock className="h-4 w-4" />
            <AlertTitle>Account Locked</AlertTitle>
            <AlertDescription>
              Too many failed login attempts. Please contact your system administrator to unlock your account.
            </AlertDescription>
          </Alert>
        )}

        {!isLocked && errorMsg && (
          <Alert variant="destructive" className="border-destructive/50 bg-destructive/10 text-destructive" data-testid="alert-error">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Authentication Failed</AlertTitle>
            <AlertDescription>
              {errorMsg}
              {failedAttempts > 0 && <div className="mt-1 font-mono text-xs">Failed attempts: {failedAttempts}</div>}
            </AlertDescription>
          </Alert>
        )}

        <Card className="border-border shadow-xl bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Secure Login</CardTitle>
            <CardDescription>Authenticate to access the command center.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Agent ID / Username</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g. jsmith" 
                          {...field} 
                          disabled={isLocked || loginMutation.isPending}
                          className="font-mono bg-background"
                          data-testid="input-username"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Passcode</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="••••••••" 
                          {...field} 
                          disabled={isLocked || loginMutation.isPending}
                          className="font-mono bg-background"
                          data-testid="input-password"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full font-bold tracking-wide" 
                  disabled={isLocked || loginMutation.isPending}
                  data-testid="button-submit"
                >
                  {loginMutation.isPending ? "AUTHENTICATING..." : "INITIATE SESSION"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
        
        <div className="text-center">
          <p className="text-xs text-muted-foreground font-mono">
            UNAUTHORIZED ACCESS IS STRICTLY PROHIBITED
          </p>
        </div>
      </div>
    </div>
  );
}
