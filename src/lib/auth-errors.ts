export function formatBetterAuthError(
  code?: string | null,
  description?: string | null
): string | null {
  if (!code) return null;

  switch (code) {
    case "account_not_linked":
      return 'An account with this email already uses Email & Password sign-in. Sign in with your password below and click "Link Google" under Me -> Privacy & Security, or use another Google email.';
    case "email_does_not_match":
      return "The selected Google account email does not match your signed-in CERA Circle email.";
    case "account_already_linked_to_different_user":
      return "This Google account is already linked to a different CERA Circle user.";
    case "unable_to_link_account":
      return "Could not link this Google account. Please refresh and try again.";
    case "access_denied":
      return "Google sign-in was cancelled. You can retry or sign in with your email and password.";
    case "state_mismatch":
    case "state_not_found":
    case "state_security_mismatch":
      return "Your sign-in session expired or cookies were blocked. Please try again.";
    case "unable_to_get_user_info":
    case "email_not_found":
    case "email_not_verified":
      return "Google did not return a verified email address for this account.";
    default:
      return description || `Sign-in could not be completed (${code}).`;
  }
}
