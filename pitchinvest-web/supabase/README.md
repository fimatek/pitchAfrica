# Backend Supabase — PitchInvest

## Mise en route

1. Installer la CLI : `npm install -g supabase` (ou `scoop install supabase` sous Windows).
2. Créer un projet sur [supabase.com](https://supabase.com), récupérer `Project URL` et `anon key`.
3. Lier le repo : `supabase link --project-ref <ref-du-projet>`.
4. Appliquer le schéma : `supabase db push` (ou copier `migrations/*.sql` dans l'éditeur SQL).
5. Charger les données de démo : contenu de `seed.sql` dans l'éditeur SQL.
6. Côté front, renseigner `.env.local` (voir `.env.example` à la racine).

## Edge Functions

| Fonction | Rôle | Secrets requis |
|---|---|---|
| `send-sms` | Hook Auth « Send SMS » → OTP via Africa's Talking | `AT_API_KEY`, `AT_USERNAME`, `AT_SENDER_ID` (optionnel), `SEND_SMS_HOOK_SECRET` |
| `verify-flutterwave` | Vérifie une transaction après le callback front | `FLW_SECRET_KEY` |
| `flutterwave-webhook` | Webhook Flutterwave (source de vérité paiements) | `FLW_SECRET_HASH` |
| `livekit-token` | Génère un token LiveKit selon le rôle | `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL` |
| `stream-upload-url` | URL d'upload direct Cloudflare Stream | `CF_ACCOUNT_ID` (ID hex 32 car., pas le nom du compte), `CF_STREAM_TOKEN` (permission Stream Edit). Stream doit être activé sur le compte. Le code client `VITE_CF_STREAM_CUSTOMER_CODE` n’est pas l’Account ID. Si Stream n’est pas activé, le front envoie la vidéo dans le bucket Storage `pitch-videos`. |
| `stream-webhook` | Webhook Cloudflare Stream (vidéo prête) | `CF_WEBHOOK_SECRET` |
| `livekit-egress` | Enregistrement live → replay Cloudflare Stream | `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL`, `CF_ACCOUNT_ID`, `CF_STREAM_TOKEN` |

Déploiement :

```bash
supabase functions deploy send-sms verify-flutterwave flutterwave-webhook livekit-token livekit-egress stream-upload-url stream-webhook
supabase secrets set FLW_SECRET_KEY=... FLW_SECRET_HASH=... LIVEKIT_URL=... LIVEKIT_API_KEY=... LIVEKIT_API_SECRET=... CF_ACCOUNT_ID=... CF_STREAM_TOKEN=... CF_WEBHOOK_SECRET=... AT_API_KEY=... AT_USERNAME=...
```

## E-mail OTP (Auth)

`signInWithOtp({ email })` envoie par défaut un **lien magique**, pas un code.
Pour l’étape 2 de l’inscription, les modèles **Magic Link** et **Confirm signup**
doivent contenir `{{ .Token }}` (voir `supabase/templates/`).

Dans le dashboard : **Authentication → Email Templates**. Ajouter aussi
`http://localhost:5173/**` et l’URL Vercel réelle dans **URL Configuration**.
Le Site URL actuel `https://pitch-invest-fimatek-dev.vercel.app/` renvoie 404 :
un clic sur le lien de confirmation affiche alors une page 404.

Ne pas lancer `supabase config push` depuis ce dépôt : le `site_url` local
écraserait la production avec `http://localhost:5173`.

## Cloudflare Stream

`CF_ACCOUNT_ID` est l’identifiant hexadécimal du compte (32 caractères), visible
dans l’URL du dashboard. Ce n’est ni le nom du compte (`Fimatek`), ni le code
client `customer-<code>.cloudflarestream.com`.

L’upload API échoue avec `Cloudflare Stream not enabled` tant que Stream n’est
pas souscrit sur le compte. Dans ce cas, la publication utilise le bucket
Storage `pitch-videos` et `preview_url`.

## Hook SMS (Auth)

Dans le dashboard Supabase : **Authentication → Providers → Phone** doit être
activé, puis **Authentication → Hooks → Send SMS hook** doit pointer vers
l'Edge Function `send-sms`. Copier le secret généré dans
`SEND_SMS_HOOK_SECRET`. Sans provider téléphone activé, Auth répond
`phone_provider_disabled` et aucun SMS n'est envoyé.

Le fournisseur e-mail intégré de Supabase est limité à **2 messages par heure**
tant qu'un SMTP personnalisé n'est pas configuré. Au-delà, Auth répond
`over_email_send_rate_limit`.

## Webhook Flutterwave

Dans le dashboard Flutterwave : **Settings → Webhooks** → URL :
`https://<ref>.supabase.co/functions/v1/flutterwave-webhook`, et renseigner le
« secret hash » identique à `FLW_SECRET_HASH`.
