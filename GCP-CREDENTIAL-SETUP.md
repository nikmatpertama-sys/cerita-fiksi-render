# Gemini Enterprise TTS — Google Cloud credential setup

The existing `GEMINI1`, `GEMINI2`, and `GEMINI3` secrets are valid
Gemini Developer API keys. They are kept as-is, but they cannot authenticate
the required `gemini-3.8-flash-tts` model. The model is served through the
Gemini Enterprise Agent Platform API and uses Google Cloud OAuth.

## Minimum setup (one service account)

1. Open https://console.cloud.google.com/ and select or create a Google Cloud
   project. Enable billing for the project.
2. Open **APIs & Services → Library**, find **Vertex AI API**
   (`aiplatform.googleapis.com`), and enable it.
3. Open **IAM & Admin → Service Accounts → Create service account**.
4. Assign the service account the **Vertex AI User**
   (`roles/aiplatform.user`) role on that project.
5. Open the new service account → **Keys → Add key → Create new key → JSON**.
   Download the JSON file.
6. In this GitHub repository open **Settings → Secrets and variables → Actions
   → New repository secret**.
7. Set the name to exactly `GCP_TTS_SA1_JSON`. Open the downloaded JSON file
   with a text editor and paste the entire JSON content into the secret value.
   Do not upload the JSON file to the repository and do not paste the content
   into ChatGPT.

The preflight workflow reads that secret, exchanges it for a short-lived
OAuth token, and reports whether the credential can authenticate. It does
not generate speech. A successful OAuth check still does not prove model
permission or billing: the first proof is the 50-character audition.

## Optional rotation (two more projects)

If you need more than one independent Google Cloud quota, create a second
and third Google Cloud project and repeat the process. Store their service
account JSON as `GCP_TTS_SA2_JSON` and `GCP_TTS_SA3_JSON`. The project IDs in
the JSON must be different. Multiple service accounts or keys inside the
same Google Cloud project share that project's quota and do not create extra
capacity.

## Security

- Never commit service-account JSON files.
- Never send API keys or service-account JSON through chat.
- Limit the service account to the project and the Vertex AI User role.
- Rotate/delete a downloaded JSON key if it is accidentally exposed.
