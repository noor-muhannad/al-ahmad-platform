import { writeFile } from "node:fs/promises";

const config = {
  apiBaseUrl: process.env.API_BASE_URL || "",
  supportEmail: process.env.PUBLIC_SUPPORT_EMAIL || "support@alahmad.app",
  guidePhone: process.env.GUIDE_PHONE || "",
  trial: process.env.TRIAL === "1",
  privacyPolicyUrl: process.env.PUBLIC_PRIVACY_POLICY_URL || "./privacy-policy.html"
};

await writeFile("www/src/runtime-config.js", `window.AL_AHMAD_CONFIG = Object.freeze(${JSON.stringify(config, null, 2)});\n`);
