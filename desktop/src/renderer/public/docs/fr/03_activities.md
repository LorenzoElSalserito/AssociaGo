# 3. Gestion des activités

La page **Activités** regroupe cours, ateliers et séminaires. Le bouton **Coupons** en haut ouvre les coupons (voir chapitre 9).

## 3.1 Liste des activités

Pour chaque activité, le tableau affiche :
- le nom et la catégorie ;
- la période (date de début et de fin) ;
- le nombre maximal de participants, ou « Illimité » s'il n'y a pas de limite ;
- le statut.

**Rechercher des activités...** filtre par nom. Les actions de chaque ligne sont **Voir les détails**, **Modifier** et **Supprimer**.

## 3.2 Créer une activité

Appuyez sur **Ajouter une activité**.

### Données principales
- **Nom de l'activité** et **Catégorie** sont obligatoires. Les catégories sont Cours, Atelier, Séminaire et Autre.
- **Description** et **Lieu**.
- **Date de début** (obligatoire), **Date de fin**, **Heure de début** et **Heure de fin**.
- **Détails de l'horaire** : note libre, par exemple « Lun/Mer 18-20 ».

### Inscription et coûts
- **Coût** et **Type d'abonnement** : Unique, Mensuel ou Annuel.
- **Max participants** : laissez-le vide s'il n'y a pas de limite.
- **Inscription requise** et **Générer une facture**.
- **Chemin/URL du document** et **Chemin/URL de l'image**, pour joindre du matériel.

Appuyez sur **Enregistrer l'activité** pour confirmer.

## 3.3 Fiche détaillée

En haut, quatre indicateurs : **Participants**, **Revenus**, **Coûts** et **Bénéfice net**. En dessous se trouvent six onglets.

### Participants
**Ajouter un participant** ouvre la liste des membres (**Sélectionner un membre**) et un champ facultatif **Code promo** (voir 9.3). Le montant dû est le coût de l'activité, moins l'éventuelle réduction. Le tableau affiche le statut et le paiement de chaque participant (Payé, En attente) avec le montant dû et, le cas échéant, le coupon utilisé et la réduction ; il permet aussi de le retirer.

Dans les **Revenus**, les cotisations pas encore payées comptent pour le montant dû, réduction déjà déduite.

### Calendrier
**Ajouter un horaire** enregistre les séances récurrentes : jour de la semaine, heure de début et de fin, lieu (facultatif).

### Instructeurs
**Ajouter un animateur** enregistre :
- le prénom et le nom (obligatoires), l'email, le téléphone ;
- **Spécialisation** et **Certifications** (ex. CONI, FIGC) ;
- **Type de rémunération** (Horaire, Forfait ou Pourcentage) et le montant.

### Coûts
**Ajouter un coût** enregistre les dépenses de l'activité :
- description, montant et date (obligatoires) ;
- catégorie : Matériel, Équipement, Personnel, Location / lieu, Marketing, Autre ;
- fournisseur, **Coût récurrent** et notes.

Les coûts entrent dans le calcul du Bénéfice net.

### Attestations
Choisissez un modèle et appuyez sur **Émission groupée** pour émettre une attestation à chaque participant actif inscrit en tant que membre. Les modèles se créent dans la section Attestations (chapitre 11).

### Importation CSV
Importez les participants depuis un fichier CSV :
1. téléchargez le format d'exemple ;
2. appuyez sur **Générer l'aperçu**, qui affiche les lignes valides, ignorées et les erreurs ;
3. appuyez sur **Confirmer l'importation**.

## 3.4 Rapport

Le bouton **Rapport** télécharge un PDF récapitulatif de l'activité : données principales et nombre de participants.

**Registre au format Excel** télécharge un fichier .xlsx à deux feuilles : **Participants** (inscription et paiements) et **Présences** (une ligne par personne et par séance), plus la feuille **Avertissement**.
