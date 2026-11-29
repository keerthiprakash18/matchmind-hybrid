/** Safe, actionable inference errors; never surface raw URLs, keys, tokens or prompts. */
export function friendlyInferenceError(error, environment = 'development') {
  const text = error instanceof Error ? error.message : String(error ?? '');
  if (error?.name === 'TimeoutError' || /timed? ?out|timeout/i.test(text)) return 'Analysis timed out. Device setup may take longer on first use. Check the model download or connection, then retry.';
  if (error?.name === 'AbortError') return 'Analysis stopped. Notes already sent to the cloud cannot be recalled.';
  if (/Connect your own Firebase project/i.test(text)) return 'AI setup is required. Follow the Firebase and App Check configuration instructions in the README; the local notebook and exports are ready to use.';
  if (/app check|attestation|appcheck|recaptcha/i.test(text)) {
    if (environment === 'production') return 'App Check authorization failed. Check reCAPTCHA Enterprise allowed domains and the matching Firebase App Check site key; the published app must not use debug tokens.';
    return 'App Check authorization failed in local development. Verify the locally registered debug token for this Firebase Web App; never share debug credentials.';
  }
  if (/404|no longer available|model.*not found/i.test(text)) return 'AI model unavailable. Verify the configured Firebase AI Logic model is currently supported.';
  if (/429|quota|resource.exhausted|rate.limit/i.test(text)) return 'Request limit reached. Review free-tier quota, then retry later.';
  if (/offline|network|fetch failed|failed to fetch/i.test(text)) return 'Network unavailable. On-device mode requires a compatible Chrome model already installed.';
  if (/on.device|device.*unsupported|model.*download|not available/i.test(text)) return 'On-device AI is not ready. Check Chrome support or select Cloud mode.';
  return 'AI request failed. Check browser diagnostics for the error code without sharing private observations or tokens.';
}
