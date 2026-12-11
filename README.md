# ORDR.

**Moins de chaos. Plus de maîtrise.**

ORDR. est une application web de productivité personnelle, pensée pour centraliser son organisation quotidienne dans une interface minimaliste.

[Ouvrir ORDR.](https://ichfatima.github.io/ORDR./)

## Fonctionnalités

- Tableau de bord, tâches, calendrier et projets
- Habitudes, objectifs, carnet de notes et minuteur de concentration
- Mode clair/sombre et préférences personnalisées
- Compte utilisateur, connexion et récupération du mot de passe
- Sauvegarde JSON et synchronisation des données par compte
- Détection des conflits de versions entre appareils
- Interface responsive et installation comme application web (PWA)
- Interface de suppression de compte

## Technologies

HTML, CSS, JavaScript, Supabase Auth, PostgreSQL, JSONB, Row Level Security (RLS), GitHub Pages et Web App Manifest.

## Architecture

- `index.html` : point d’entrée
- `login.html` : authentification
- `espace.html` : espace personnel et synchronisation
- `recovery.html` : récupération du mot de passe
- `style.css` : identité visuelle
- `manifest.json`, `sw.js` et icônes : installation PWA et cache des ressources statiques
- `confidentialite.html` et `conditions.html` : pages juridiques à compléter avant ouverture au public

## Installation et configuration

Ouvrir le site en HTTPS. La version connectée nécessite Internet au démarrage et un compte Supabase. Pour déployer une copie indépendante, configurer son propre projet Supabase, ses URL de redirection et la table `ordr_data` avec les politiques RLS par utilisateur, la colonne `revision` et la fonction de suppression de compte autorisée uniquement pour le compte courant. Ne jamais placer de clé secrète dans le code public.

## État du projet

Version 2.0 — bêta de développement, décembre 2026. La sauvegarde cloud a été observée et des tests de permissions RLS ont été réalisés. La validation complète sur plusieurs appareils, la récupération du mot de passe et la suppression du compte restent à confirmer. Les pages juridiques sont des brouillons à compléter. Le mode connecté n’est pas garanti hors connexion. Ne pas publier de sauvegardes contenant des données personnelles.

## Objectifs pédagogiques

Développer une application front-end, intégrer une authentification, structurer une base de données et gérer la synchronisation, les contrôles d’accès et le déploiement web.
