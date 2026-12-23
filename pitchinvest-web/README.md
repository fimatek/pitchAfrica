# PitchInvest — prototype frontend

Maquette React + Tailwind v4 d’une plateforme vidéo de pitch africaine, **direction YouTube**.

- Primaire : `#FF5500` · Secondaire : `#023246`
- Police : Roboto · taille de base 14 px (mobile-first, 3G-aware)
- Front production-ready + **brancement optionnel Supabase Auth (OTP SMS) et Flutterwave Sandbox**.
  Sans clés configurées, l’app reste 100 % fonctionnelle en mode maquette.

## Démarrer

```powershell
cd pitchinvest-web
npm install
npm run dev
```

Ouvrir l’URL indiquée par Vite (souvent `http://localhost:5173`).

| Route          | Écran                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------- |
| `/`            | Accueil PitchInvest : hero vidéo featured + tendances + sections piliers / FAQ / etc.      |
| `/inscription` | Onboarding 4 étapes (identité → OTP SMS → profil métier → préférences). Query params `?role=porteur` / `?role=investisseur` préselectionnent le rôle, `?lang=en|sw|ha|pt` change la langue. Sélecteur de langue dans la TopBar — wizard intégralement traduit en **fr / en / sw / ha / pt**. |
| `/feed`        | Feed investisseur : TopBar + Sidebar + chips secteur + grille de cartes vidéo              |
| `/projet/:id`  | Fiche projet : lecteur, équipe, financials clés, offres reçues, formulaire « Faire une offre » |
| `/live/:id`    | Pitch live : jury 5 webcams, stage entrepreneur, chat spectateurs, timer 4 phases, offres en direct |
| `/entreprise`  | Dashboard porteur : KPI agrégés, mes pitchs, engagement 14 j, offres cross-projets, crédibilité, prochains lives |
| `/investisseur` | Dashboard investisseur : portefeuille avec jalons escrow interactifs, capital déployé 12 mois, offres en cours, watchlist, réputation, invitations jury |
| `/paiement/:id` | Tunnel paiement & escrow : wizard 5 étapes (récap → devise + tranches → moyen de paiement → OTP + signature → confirmation). Query params `?amount=…&equity=…` |

Le feed lit les `searchParams` (`?sector=Tech`, `?q=…`, `?status=…`) pour rester partageable.

## Build production

```powershell
npm run build
```

> Si le binding natif Rolldown manque sous Windows, exécuter
> `npm install @rolldown/binding-win32-x64-msvc -D` (déjà présent dans `package.json`).

## Backend réel (Supabase + Cloudflare Stream + LiveKit + Flutterwave)

L'app détecte automatiquement la présence des variables d'environnement et
bascule du mode maquette au mode réel sans toucher au code. Chaque brique
s'active indépendamment :

| Brique | Variables front | Ce qui s'active |
|---|---|---|
| Supabase | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Auth OTP SMS, feed/fiche/dashboards sur la BDD, offres, watchlist, chat live, notifications temps réel |
| Flutterwave | `VITE_FLUTTERWAVE_PUBLIC_KEY` | Paiement escrow réel (sandbox), vérification serveur via Edge Function |
| Cloudflare Stream | `VITE_CF_STREAM_CUSTOMER_CODE` | Upload de pitch vidéo par le porteur + lecture HLS dans le feed |
| LiveKit | `VITE_LIVEKIT_URL` | Live WebRTC réel (caméra porteur, jury, partage d'écran, enregistrement replay) |

### 1. Créer `.env.local`

Copier `.env.example` puis renseigner les valeurs. Sans ces variables : OTP
simulé (n'importe quelle valeur) et données mockées.

### 2. Déployer le backend Supabase

Le schéma complet (tables, RLS, triggers de notification, seed) et les
7 Edge Functions (`send-sms`, `verify-flutterwave`, `flutterwave-webhook`,
`livekit-token`, `livekit-egress`, `stream-upload-url`, `stream-webhook`)
vivent dans [`supabase/`](supabase/README.md) — suivre son README pas à pas :

```powershell
supabase link --project-ref <ref>
supabase db push          # migrations
supabase functions deploy # Edge Functions
supabase secrets set ...  # FLW_SECRET_KEY, LIVEKIT_*, CF_*, AT_*
```

### 3. Configurer Flutterwave (Sandbox)

1. Créer un compte sur [dashboard.flutterwave.com](https://dashboard.flutterwave.com)
   en mode **Test**.
2. `Settings → API keys` → copier la **Public Key** (`FLWPUBK_TEST-...`) dans
   `.env.local` et la **Secret Key** dans les secrets Supabase (`FLW_SECRET_KEY`).
3. `Settings → Webhooks` → pointer vers l'Edge Function `flutterwave-webhook`
   et renseigner le secret hash (`FLW_SECRET_HASH`).
4. Cartes de test : voir [docs Flutterwave](https://developer.flutterwave.com/docs/test-cards-and-bank-accounts).
   - Carte succès : `5531 8866 5214 2950` · CVV `564` · Expiration `09/32` · PIN `3310` · OTP `12345`.

### 4. Déploiement production

- **Front** : Vercel — importer le repo, racine `pitchinvest-web/`, framework Vite.
  Renseigner toutes les variables `VITE_*` dans *Project Settings → Environment
  Variables*. Le fichier `vercel.json` gère les rewrites SPA.
- **Edge Functions** : `supabase functions deploy` (voir `supabase/README.md`).
- **Webhooks** : Cloudflare Stream → `stream-webhook`, Flutterwave → `flutterwave-webhook`.
- **Vérification finale** : dérouler le parcours complet en mode réel
  (onboarding OTP → upload pitch → offre → live → paiement) puis en mode
  maquette (sans `.env.local`) pour valider le repli.

## Organisation

```
src/
├── components/
│   ├── yt/        ← shell YouTube (TopBar, Sidebar, FilterChips, VideoCard, Icon…)
│   ├── project/   ← modale watch-page (PitchVideoPreview)
│   ├── onboarding/← illustrations SVG inline du wizard d’inscription
│   ├── LogoMark, PitchButton, PitchLink, LanguageSwitcher, StatChip
├── content/       ← landingCopy / onboardingCopy (5 langues), mocks projets / live / dashboards / paiement
├── context/       ← AuthContext (provider Supabase OTP + fallback mock)
├── lib/           ← env.ts (flags), supabase.ts, flutterwave.ts, formatters, posterGradients
└── pages/         ← LandingPage, OnboardingPage, InvestorFeedPage, ProjectDetailPage, LivePitchPage, EntrepreneurDashboardPage, InvestorDashboardPage, PaymentEscrowPage
```

## Livraisons

Les 7 écrans demandés (landing → feed → fiche projet → live → dashboard porteur → dashboard investisseur → tunnel paiement) sont branchés sur des données mockées, **précédés d’un onboarding 4 étapes** (`/inscription`).
L’étape téléphone et la signature du tunnel paiement peuvent être branchées en un clic
sur Supabase Auth et Flutterwave Sandbox (cf. section Backend ci-dessus).

## Démo end-to-end (sans backend)

```
1. /                                  → landing PitchInvest
2. /inscription?role=porteur          → onboarding 4 étapes (porteur)
   OU /inscription?role=investisseur  → onboarding 4 étapes (investisseur)
3. /feed                              → feed vidéo investisseur
4. /projet/pa-nova                    → fiche détaillée AgriTwin
5. /live/pa-nova                      → pitch live (jury, chat, offres)
6. /entreprise                        → dashboard porteur (Aminata)
7. /investisseur                      → dashboard investisseur (Adèle)
8. /paiement/pa-nova?amount=24000&equity=8  → tunnel escrow
```
