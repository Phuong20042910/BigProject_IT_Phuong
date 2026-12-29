"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthForm, type AuthMode } from "@/components/auth/auth-form";
import { useApp } from "@/context/app-context";
import { authApi, type AuthTenant } from "@/lib/api/services/auth.api";
import { ROLE_HOME } from "@/lib/nav";
import { errorText, useApiAction } from "./live-session";

export function LiveLogin({ mode }: { mode: AuthMode }) {
  const [tenants, setTenants] = useState<AuthTenant[]>([]);
  const [tenant, setTenant] = useState("");
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { login, register } = useApp();
  const router = useRouter();
  const action = useApiAction();

  useEffect(() => {
    const controller = new AbortController();
    authApi.listTenants().then((items) => {
      if (!controller.signal.aborted) setTenants(items);
    }).catch((error) => {
      if (!controller.signal.aborted) setLoadError(errorText(error));
    });
    return () => controller.abort();
  }, [attempt]);

  return <AuthForm mode={mode} tenants={tenants} tenant={tenant} onTenantChange={setTenant}
    busy={action.busy} error={action.failed ? action.message : undefined} tenantError={loadError}
    onRetryTenants={() => { setLoadError(""); setAttempt((value) => value + 1); }}
    onSubmit={({ email, password, name, tenant: slug }) => void action.run(async () => {
      const role = mode === "register" ? await register({ email, password, fullName: name, tenantSlug: slug })
        : await login({ email, password, tenantSlug: slug });
      router.replace(ROLE_HOME[role]);
    })} />;
}
