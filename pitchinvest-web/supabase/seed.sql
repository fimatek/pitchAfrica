-- Seed de développement PitchInvest — reprend les données de
-- src/content/mockProjects.ts pour que le front réel affiche le même contenu
-- que la maquette. À exécuter via `supabase db reset` (local) ou l'éditeur SQL.
--
-- Médias de test : miniatures Unsplash + clips MP4 publics (preview_url).
-- Relancer ce fichier met à jour les médias même si les pitchs existent déjà.

insert into public.pitches
  (id, title, sector, country, currency_label, amount_label, amount_usd_equivalent,
   equity_offered_pct, views, offers_count, likes, comments, status,
   live_session_label, pitch_duration_min, tailor_fit, synopsis,
   thumbnail_url, preview_url, video_status, video_duration_s)
values
  ('pa-nova', 'AgriTwin · irrigation solaire précise 22', 'Agri-food', 'Mali', 'CFA',
   '42 000 000 CFA', 68000, 17, 12840, 18, 640, 58, 'deal_encours',
   'Mercredi · 17h30 UTC · public', 2, true,
   'Capteurs + paiement fermier pour 520 parcelles hors réseau électrique.',
   'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
   'ready', 10),
  ('cf-sante', 'LumaCare · téléconsult prépayée', 'Santé', 'Sénégal', 'XOF',
   '25 000 000 XOF', 40000, 21, 9400, 11, 512, 33, 'recherche',
   'Samedi · 09h45 UTC · sur invitation', 2, true,
   'Cliniques + pharmacie urbaine reliées avec USSD quand LTE est lent.',
   'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
   'ready', 5),
  ('ed-rw', 'KinaScholar · classes hybrides rurales', 'Éducation', 'Rwanda', 'USD',
   '48 000 USD', 48000, 15, 7200, 9, 401, 24, 'recherche',
   'À planifier', 3, false,
   'Contenus courts sur carte SD relayés par mini serveurs offline.',
   'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
   'ready', 10),
  ('log-gha', 'KasiGo Cold · dernier kilomètre refroidi', 'Logistique', 'Ghana', 'GHS',
   '650 000 GHS', 52000, 22, 5100, 7, 230, 19, 'deal_encours',
   'Jeudi · 14h30 UTC · public', 2, true,
   'Micro-hub solaire reliant marchés de quartier avec alertes WhatsApp.',
   'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
   'ready', 10),
  ('tech-ng', 'MojaPay · portefeuilles coopératives', 'Tech', 'Nigeria', 'NGN',
   '75 000 000 NGN', 47500, 13, 18900, 27, 1102, 86, 'finance',
   'Replay publié', 2, true,
   'Escrow automatique reliant mobile money coopératives + banques régionales.',
   'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://flutter.github.io/assets-for-api-docs/assets/videos/bee.mp4',
   'ready', 8),
  ('agri-ke', 'MaziwaPlus · hubs lait periurbains', 'Agri-food', 'Kenya', 'KES',
   '4 900 000 KES', 35000, 26, 6400, 6, 210, 12, 'recherche',
   'Lundi · 16h30 EAT · public', 2, false,
   'Chaîne du froid + paiement coopérative après contrôle SMS simple.',
   'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://www.w3schools.com/html/mov_bbb.mp4',
   'ready', 10),
  ('edu-ci', 'Déclic Primaire · tablettes reconditionnées', 'Éducation', 'Côte d''Ivoire', 'XOF',
   '12 000 000 XOF', 19500, 33, 3200, 4, 150, 14, 'recherche',
   'Session privée sur invitation', 1, false,
   'Contenus ministère téléchargés hors-ligne la nuit pour profs peu de data.',
   'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
   'ready', 6),
  ('sante-ke', 'MamaPulse · suivi communautaire', 'Santé', 'Kenya', 'USD',
   '3 900 USD', 3900, 10, 2100, 3, 95, 6, 'recherche',
   'Samedi · Nairobi hub', 1, true,
   'Capteurs abordables + hotline nationale low-data avec accords sages-femmes.',
   'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4',
   'ready', 5),
  ('energy-tn', 'DesertGlow · kits solaires pay-as-you-go', 'Énergie', 'Tunisie', 'TND',
   '220 000 TND', 68000, 28, 4500, 5, 180, 9, 'deal_encours',
   'Replay sous 72h', 3, false,
   'Abonnement progressif + coupure automatique si deux paiements retardés.',
   'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://www.w3schools.com/html/movie.mp4',
   'ready', 12),
  ('food-sn', 'Téranga Snack · farines enrichies locales', 'Agri-food', 'Sénégal', 'XOF',
   '8 000 000 XOF', 13000, 19, 2800, 2, 88, 4, 'recherche',
   'Mercredi invite-only', 2, false,
   'Coopérative femmes + trois saveurs enrichies micronutrition pour marchés.',
   'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://filesamples.com/samples/video/mp4/sample_640x360.mp4',
   'ready', 13),
  ('edu-ng', 'LeapSTEM · immersion arabe-anglais', 'Éducation', 'Nigeria', 'USD',
   '120 000 USD', 120000, 22, 15000, 14, 900, 40, 'deal_encours',
   'Casting jury · 6 sièges encore libres', 3, true,
   'Programme hybride + kits relais téléphone entrée de gamme offline.',
   'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1280&h=720&q=80',
   'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
   'ready', 10)
on conflict (id) do update set
  thumbnail_url = excluded.thumbnail_url,
  preview_url = excluded.preview_url,
  video_status = excluded.video_status,
  video_duration_s = excluded.video_duration_s,
  updated_at = now();

-- Fiche détaillée curatée (AgriTwin). Les autres fiches sont insérées par
-- la migration 20261223000002_dynamic_app.sql.
insert into public.pitch_details
  (pitch_id, long_description, highlights, team, financials, tags,
   funded_percentage, campaign_window, next_live_label)
values
  ('pa-nova',
   'AgriTwin transforme l''irrigation des petites parcelles maraîchères : nos capteurs solaires mesurent l''humidité du sol toutes les 15 minutes et déclenchent la pompe seulement quand c''est nécessaire. Les fermiers paient par mobile money (MTN, Orange) à la goutte d''eau réellement consommée, et reçoivent un récap SMS chaque dimanche. En 14 mois, nous couvrons 520 exploitations au Mali et au Burkina Faso.',
   '["Réduction d''eau mesurée : −37 % vs irrigation traditionnelle", "Paiement à la consommation déjà testé avec MTN MoMo", "Partenariat actif avec 3 coopératives faîtières", "Brevet en cours · capteur solaire low-cost ~12 USD"]'::jsonb,
   '[{"name":"Aminata Traoré","role":"Co-fondatrice · CEO","country":"Mali","bio":"Ingénieure agronome (IPR Katibougou), 7 ans chez SOS Sahel sur l''irrigation goutte-à-goutte."},{"name":"Kwame Mensah","role":"Co-fondateur · CTO","country":"Ghana","bio":"Ex-Andela, IoT embarqué bas consommation. A déjà conçu trois capteurs solaires open hardware."},{"name":"Fatou Diallo","role":"Responsable terrain","country":"Burkina Faso","bio":"Coordonne les coopératives, formatrice MoMo, parle bambara, mooré et dioula."}]'::jsonb,
   '[{"label":"Revenus 12 derniers mois","value":"38 200 USD","trend":"up","hint":"×3,2 vs N-1"},{"label":"Exploitations actives","value":"520","trend":"up","hint":"+82 ce trimestre"},{"label":"Coût d''acquisition","value":"14 USD","trend":"down","hint":"via coopératives"},{"label":"Trésorerie restante","value":"5 mois","trend":"flat","hint":"avec runway prudent"}]'::jsonb,
   '["Irrigation", "IoT solaire", "MTN MoMo", "Coopératives"]'::jsonb,
   38, 'Levée ouverte jusqu''au 20 juin', 'Pitch live mercredi 17h30 UTC')
on conflict (pitch_id) do nothing;

-- Une session live de démonstration (AgriTwin).
insert into public.live_sessions (pitch_id, title, status, phase, livekit_room)
values ('pa-nova', 'Live Session · AgriTwin', 'scheduled', 'pitch', 'pitch-pa-nova')
on conflict (livekit_room) do nothing;
