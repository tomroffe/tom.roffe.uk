/** Explains why a passkey could not be created. */
export function passkeyError(error: {
  code?: string;
  message?: string;
}): string {
  switch (error.code) {
    case "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED":
      return "This device or password manager already has a passkey for this site. Sign in with that one.";
    // What browsers say for a cancelled, timed out or refused request.
    case "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY":
      return "The browser did not create a passkey. It was cancelled or timed out, or this device already has one for this site.";
    default:
      return error.message || "The passkey could not be created.";
  }
}
