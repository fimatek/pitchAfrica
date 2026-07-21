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

## Backend (Supabase Auth + Flutterwave Sandbox)

L’app détecte automatiquement la présence des variables d’environnement et
bascule du mode maquette au mode réel sans toucher au code.

### 1. Créer `.env.local`

Copier `.env.example` puis renseigner les valeurs :

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=ey...
VITE_FLUTTERWAVE_PUBLIC_KEY=FLWPUBK_TEST-XXXX-X
VITE_FLUTTERWAVE_REDIRECT_URL=http://localhost:5173/paiement/callback
```

> Sans ces variables : OTP simulé (n’importe quelle valeur) et paiement mocké.

### 2. Configurer Supabase

1. Activer **Phone Auth** : `Authentication → Providers → Phone` (Twilio, MessageBird ou
   Vonage côté Supabase).
2. Exécuter le SQL ci-dessous dans **SQL Editor** :

```sql
-- Profils PitchInvest
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('porteur','investisseur')),
  full_name text not null,
  country text,
  phone text,
  preferred_lang text not null default 'fr',
  sectors jsonb default '[]'::jsonb,
  countries jsonb default '[]'::jsonb,
  ticket_bucket text,
  amount_bucket text,
  bio text,
  accept_tos boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "profil_self_select" on public.profiles
  for select using (auth.uid() = id);
create policy "profil_self_upsert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profil_self_update" on public.profiles
  for update using (auth.uid() = id);

-- Transactions escrow Flutterwave
create table public.escrow_transactions (
  id uuid primary key default gen_random_uuid(),
  project_id text not null,
  investor_id uuid references auth.users on delete set null,
  amount_usd numeric not null,
  equity_pct numeric not null,
  currency text not null,
  channel text not null,
  flw_tx_ref text not null unique,
  flw_transaction_id bigint,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table public.escrow_transactions enable row level security;
create policy "escrow_self_read" on public.escrow_transactions
  for select using (auth.uid() = investor_id);
create policy "escrow_self_insert" on public.escrow_transactions
  for insert with check (auth.uid() = investor_id);
```

### 3. Configurer Flutterwave (Sandbox)

1. Créer un compte sur [dashboard.flutterwave.com](https://dashboard.flutterwave.com)
   en mode **Test**.
2. `Settings → API keys` → copier la **Public Key** (`FLWPUBK_TEST-...`) dans
   `.env.local`.
3. Cartes de test : voir [docs Flutterwave](https://developer.flutterwave.com/docs/test-cards-and-bank-accounts).
   - Carte succès : `5531 8866 5214 2950` · CVV `564` · Expiration `09/32` · PIN `3310` · OTP `12345`.

### 4. Aller plus loin (recommandé)

- **Vérification serveur** : créer une Edge Function Supabase `verify-flutterwave` qui
  appelle `GET /v3/transactions/:id/verify` avec la **Secret key** (jamais côté front)
  puis met à jour `escrow_transactions.status`.
- **Webhook** : configurer le webhook Flutterwave (`Settings → Webhooks`) pour pointer
  vers la même Edge Function et capter les paiements asynchrones (USSD, mobile money).
- **SMS porteur** : déclencher un Twilio/AfricasTalking depuis l’Edge Function pour
  notifier le porteur dès qu’une tranche est confirmée.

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
