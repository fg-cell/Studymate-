import type { AuthConfig } from "convex/server";

// The app signs in with Firebase Auth (free Spark plan). Firebase ID tokens are
// RS256 JWTs with iss = https://securetoken.google.com/<projectId> and
// aud = <projectId>. Convex verifies them with Google's public keys, so no auth
// secrets are stored here.
const projectId = process.env.FIREBASE_PROJECT_ID || "study-mate-a5650";

export default {
  providers: [
    {
      type: "customJwt",
      applicationID: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
      jwks: "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
      algorithm: "RS256",
    },
  ],
} satisfies AuthConfig;
