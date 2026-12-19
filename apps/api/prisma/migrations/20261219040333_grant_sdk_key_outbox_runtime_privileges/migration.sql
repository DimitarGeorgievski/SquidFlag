REVOKE ALL PRIVILEGES ON TABLE "SdkKeyOutbox" FROM app;

GRANT SELECT, INSERT ON TABLE "SdkKeyOutbox" TO app;

GRANT UPDATE (
  "status",
  "attempts",
  "claimedAt",
  "nextAttemptAt",
  "lastError",
  "completedAt",
  "reconciledAt"
) ON TABLE "SdkKeyOutbox" TO app;