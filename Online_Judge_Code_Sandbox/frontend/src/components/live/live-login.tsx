"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthForm, type AuthMode } from "@/components/auth/auth-form";
import { useApp } from "@/context/app-context";
import { liveAuth, type LiveTenant } from "@/lib/api/live-api";
import { errorText, useApiAction, useLiveSession } from "./live-session";

export function LiveLogin({ mode }: { mode: AuthMode }) {
  const [tenants, setTenants] = useState<LiveTenant[]>([]);
  const [tenant, setTenant] = useState("");
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { store } = useLiveSession();
  const { setRole, setTenantSlug } = useApp();
  const router = useRouter();
  const action = useApiAction();

  useEffect(() => {
    const controller = new AbortController();
    liveAuth.tenants(controller.signal).then((items) => {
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
      const result = mode === "register" ? await liveAuth.register(email, password, name, slug)
        : await liveAuth.login(email, password, slug || undefined);
      const profile = await liveAuth.me(result.accessToken);
      store({ ...result, memberships: profile.memberships });
      const activeSlug = result.tenant?.slug ?? slug;
      if (activeSlug) setTenantSlug(activeSlug);
      const roles = result.user.roles ?? [];
      if (roles.includes("TA")) setRole("TA");
      else if (roles.includes("PS")) setRole("PS");
      else if (roles.includes("PR")) setRole("PR");
      else setRole("CT");
      router.replace("/problems");
    })} />;
}
