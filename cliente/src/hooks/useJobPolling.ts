import { useEffect, useState } from "react";
import type { AxiosInstance } from "axios";

export interface AuditJob {
    id: string;
    type: "page_audit";
    status: "queued" | "running" | "completed" | "failed";
    stage: string;
    progress: { current: number; total: number; message: string };
    attempts: number;
    maxAttempts: number;
    error: string | null;
}

export function useJobPolling(api: AxiosInstance, jobId: string | null, enabled: boolean, intervalMs = 2_000) {
    const [job, setJob] = useState<AuditJob | null>(null);
    const [error, setError] = useState<unknown>(null);

    useEffect(() => {
        if (!jobId || !enabled) return;

        let cancelled = false;
        let timeoutId: ReturnType<typeof setTimeout> | undefined;

        const poll = async () => {
            try {
                const response = await api.get(`/api/jobs/${jobId}`);
                const nextJob = response.data.job as AuditJob;
                if (cancelled) return;
                setJob(nextJob);
                setError(null);

                if (["queued", "running"].includes(nextJob.status)) {
                    timeoutId = setTimeout(poll, intervalMs);
                }
            } catch (nextError) {
                if (!cancelled) setError(nextError);
            }
        };

        void poll();
        return () => {
            cancelled = true;
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [api, enabled, intervalMs, jobId]);

    return { job, error };
}
