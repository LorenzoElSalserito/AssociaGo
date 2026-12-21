# 2. Gestion des membres

La section **Membres** contient le registre des personnes inscrites à l'association et leurs adhésions.

## 2.1 Liste des membres

Le tableau affiche le nom, l'email, le rôle, l'échéance et le statut de chaque membre.
- **Rechercher des membres...** filtre par prénom, nom ou email.
- Les actions de chaque ligne sont **Modifier**, **Renouveler l'adhésion** et **Mettre fin à l'adhésion** ; pour les anciens membres **Réadmettre**. Les anciens membres sont masqués : l'interrupteur **Afficher … anciens membres** les fait réapparaître.
- En haut se trouvent **Registre des membres**, **Information vie privée** et, si la mise à jour a laissé des données à régler, un avis avec le bouton **Commencer** (voir 2.6).
- Dans les associations de type **ASD**, le statut du certificat médical sportif apparaît aussi. En haut de la liste, un avertissement signale les certificats expirés et ceux qui expirent dans les 30 jours.

## 2.2 Nouveau membre et modification

Appuyez sur **Ajouter un membre**, ou utilisez *Inscrire un nouveau membre* depuis le Tableau de bord ou « Nouveau membre » depuis la recherche de fonctions (<kbd>Ctrl</kbd>+<kbd>K</kbd>).

### Données personnelles
- **Prénom**, **Nom**, **Date de naissance** et **Sexe** sont obligatoires.
- **Code cadastral** est le code de la commune de naissance (ex. H501 pour Rome).
- **Code fiscal** est obligatoire. Le bouton **Calculer** le déduit du prénom, du nom, de la date de naissance, du sexe et du code cadastral.
- Coordonnées : **Email**, **Téléphone**, **Adresse**, **Ville**, **Code postal**.

> **Un seul fichier.** Chaque personne n'apparaît qu'une fois, même si elle est membre de plusieurs associations ou bénévole. Si le code fiscal saisi est déjà enregistré, AssociaGo le signale et réutilise la même personne au lieu de créer un doublon ; si elle est déjà membre de cette association, l'enregistrement est refusé.

### Adhésion
- **Numéro de carte** : champ libre, mais unique dans l'association : si un autre membre a déjà ce numéro, l'application le signale et n'enregistre pas. Laissé vide, le membre n'a pas de carte.
- **Date d’inscription (réception du paiement)** : obligatoire, elle ne peut pas être dans le futur. Elle vaut aussi comme date du paiement.
- **Type / fonctions** : vous pouvez en cocher plusieurs (Membre ordinaire, Membre fondateur, Membre d’honneur, Président, Vice-président, Secrétaire, Trésorier, Administrateur).

### Cotisation
Uniquement pour un nouveau membre, **Enregistrer le paiement de la cotisation** crée aussi la recette dans Finance :
- montant proposé 20,00 €, modifiable ;
- méthode au choix entre Espèces, Virement bancaire, TPE / carte et PayPal.

En modification, la case n'est pas disponible : les paiements suivants s'enregistrent dans Finance. Le format de carte et la cotisation de base des Paramètres ne sont pas encore appliqués automatiquement dans ce formulaire.

### Certificat médical sportif (ASD uniquement)
La section **Certificat médical sportif** regroupe :
- le type (Compétitif ou Non compétitif) ;
- la date de délivrance et d'expiration ;
- le médecin certificateur, l'établissement et les notes.

### Consentements

Quand vous modifiez une personne déjà enregistrée, l’encadré **Consentements** montre ce qu’elle a accepté : le consentement, la **Base juridique**, le jour où il a été donné, **Valable jusqu’au** et l’état (**Valable**, **Expiré** ou **Retiré**). Pour en ajouter un, choisissez le **Consentement** (E-mails d’information, Traitement des données pour l’adhésion, Photos et vidéos, Communication des données à des tiers), la base juridique et, si besoin, le dernier jour de validité, puis appuyez sur **Enregistrer le consentement**. **Retirer**, après une confirmation, met fin au consentement à partir de ce moment : il reste dans l’historique avec la date du retrait. Pour une nouvelle personne, l’encadré apparaît après le premier enregistrement. Les messages informatifs (chapitre 15) ne sont envoyés qu’aux personnes ayant un consentement valide aux e-mails d’information.

## 2.3 Renouvellement et fin d'adhésion

- **Renouveler l'adhésion** demande confirmation et repousse l'échéance à **un an à partir d'aujourd'hui**. Le renouvellement n'enregistre aucun paiement : la cotisation s'enregistre dans Finances.
- **Mettre fin à l'adhésion** ouvre un formulaire avec le motif (**Démission**, **Exclusion**, **Décès**), la **date de sortie** (pas avant l'admission) et des notes pour le registre. Le membre n'est pas supprimé : il reste dans le fichier et dans le registre avec la date de sortie.
- **Réadmettre** rouvre l'adhésion d'un ancien membre ; le registre note la réadmission.

## 2.4 Import et export (ODS, Excel, CSV, JSON)

Appuyez sur **Importer ou exporter des membres** pour ouvrir le panneau.

### Import en masse avec un tableur
1. Appuyez sur **Télécharger le modèle (.ods)** : il est au format OpenDocument, ouvert et libre, et s'ouvre avec LibreOffice et tout tableur. Si vous utilisez Excel, appuyez sur **Modèle Excel (.xlsx)** : le contenu est le même. Le fichier a trois feuilles :
   - **members** : la feuille à remplir, une ligne par membre. La première ligne contient les noms de colonne (ne la modifiez pas), la deuxième des libellés lisibles. Statut et sexe ont une liste déroulante.
   - **examples** : trois exemples prêts à copier, **jamais importés** :
     - *Mario Rossi*, membre complet avec code fiscal, actif ;
     - *Giulia Bianchi*, sans code fiscal et avec deux fonctions (`MEMBER,SECRETARY`, séparées par une virgule) ;
     - *Luca Verdi*, membre **démissionnaire** : statut `RESIGNED`, avec date et motif de sortie.
   - **instructions** : quoi écrire dans chaque colonne.
2. Remplissez la feuille **members**, enregistrez et choisissez le fichier dans **Fichier ODS, Excel, CSV ou JSON**.
3. Appuyez sur **Générer l'aperçu**, vérifiez le résumé, puis **Confirmer l'importation**.

Règles :
- prénom, nom et date d'admission sont obligatoires ; pour les statuts de sortie (`RESIGNED`, `EXCLUDED`, `DECEASED`) aussi la **date de sortie** ;
- dates au format `AAAA-MM-JJ` ou `JJ/MM/AAAA`, ou dates du tableur ;
- une personne est reconnue **uniquement par son code fiscal**. Si une ligne a le même e-mail qu'une personne enregistrée mais aucun code fiscal en commun, elle est importée comme nouvelle personne et va dans **Compléter les données** comme doublon possible, à vérifier ;
- si une ligne n'est pas valide, l'import est bloqué et rien n'est écrit ;
- les membres déjà inscrits sont ignorés, sans écraser de données ;
- limite de 5000 lignes et 5 Mo par fichier.

### CSV et JSON
**Exemple CSV** / **Exemple JSON** téléchargent les mêmes exemples dans ces formats ; **Exporter** télécharge tous les membres actuels en ODS, Excel, CSV ou JSON. Dans l'export CSV, les cellules qui commencent par `=`, `+`, `-` ou `@` sont protégées, afin que les tableurs ne les exécutent pas comme des formules.

## 2.5 Registre des membres

Le **Registre des membres** (menu Personnes, ou bouton de la page Membres) est le registre légal des admissions et des sorties. AssociaGo l'écrit lui-même à chaque admission, modification des données, sortie et réadmission, et ne permet pas d'en supprimer les lignes.
- Chaque adhésion a un **numéro d'ordre**, les données de la personne, la carte, la date d'admission et celle de sortie avec son motif.
- **Année** montre qui était membre cette année-là (admis avant la fin de l'année et non sorti avant).
- **Exporter en PDF** produit le registre imprimable, **Exporter en CSV** le fichier pour tableur.
- **Exporter vers Excel** produit un fichier .xlsx dont les dates et les nombres se trient et se filtrent tout de suite ; la dernière feuille, **Avertissement**, indique l'association, la date de création et l'invitation à vérifier le document.
- Les lignes *reprises de l'archive précédente* viennent de la version d'AssociaGo utilisée avant la mise à jour.

## 2.6 Compléter les données après la mise à jour

Les versions précédentes gardaient membres, bénévoles et utilisateurs dans des archives séparées. La mise à jour les réunit dans un seul fichier **sans rien perdre** : elle ne relie d'elle-même les personnes que si le code fiscal correspond. Ce qu'elle ne peut placer avec certitude va dans **Compléter les données** (menu Personnes), un cas à la fois, avec à gauche ce que contenait l'ancienne archive et à droite le formulaire déjà rempli.

Exemples :
- **Membre à compléter** : *Anna Neri* figurait dans l'ancienne liste sans adhésion valide. Vérifiez les données, choisissez statut et date d'admission et appuyez sur **Enregistrer l'adhésion** ; si ce n'était pas une membre, **Garder seulement dans le fichier, sans adhésion**.
- **Doublon possible** : *Marco Gialli* apparaît deux fois avec le même e-mail et sans code fiscal. S'il s'agit de personnes différentes, appuyez sur **Ce sont des personnes différentes**.
- **Certificat médical à vérifier** : le certificat pourrait être sur la mauvaise personne. Confirmez ou appuyez sur **Lier à …**.
- **Bénévole sans association** et **Participant à l'assemblée** : confirmez ou corrigez le lien.

Depuis la version 0.2.3, la mise à jour vérifie aussi les liens entre les données et les numéros de carte :
- **Carte répétée** : deux adhésions avaient le même numéro. Le numéro reste à la première ; attribuez-en un nouveau à l'autre ou laissez-la sans numéro pour l'instant.
- **Lien retiré** : une donnée pointait vers un élément qui n'existe plus (par exemple une opération liée à une adhésion supprimée). Le lien a été retiré et la valeur précédente est affichée ; appuyez sur **J'ai vérifié**.
- **Donnée mise de côté** : une donnée était restée sans l'élément auquel elle appartenait (par exemple le vote d'une motion supprimée). Elle n'a pas été effacée : vous la trouvez en entier dans **Données conservées**.
- **Sans association** : une assemblée ou un bien d'inventaire enregistré sans association. Attribuez-le à celle qui est ouverte.

**Plus tard** reporte un cas. Les cas résolus restent listés en bas avec leur résultat.

**Fusionner deux fiches est le dernier recours.** C'est sous **Autres options** : à utiliser seulement si deux fiches sont vraiment la même personne et que vous ne pouvez pas corriger autrement. Choisissez la fiche à garder et confirmez ; les liens de l'autre passent à celle-ci et une copie de la fiche supprimée reste dans l'historique. La fusion est refusée si les fiches ont des codes fiscaux différents ou sont toutes deux membres de la même association.

## 2.7 Information vie privée

Chaque personne du fichier doit recevoir l'information sur le traitement des données (art. 13-14 RGPD) et la signer pour les consentements. **AssociaGo ne le fait pas à votre place : c'est votre responsabilité et celle de votre organisme.**
- À la première ouverture de la page Membres de chaque association, un avis apparaît : cochez la prise de connaissance pour continuer.
- Chaque fois que vous enregistrez une **base de données distante** dans Paramètres, l'avis réapparaît, car les données seront sur le serveur d'un tiers : indiquez-le dans l'information et désignez le fournisseur comme sous-traitant (art. 28 RGPD).
- **Télécharger le modèle (.odt)** fournit une information à adapter (s'ouvre avec LibreOffice ou Word) : remplacez les textes entre [crochets] et faites-la vérifier par votre référent vie privée. Le bouton **Information vie privée** de la page Membres la rouvre à tout moment. Le modèle est en italien.

> La carte de membre imprimable n'est pas encore disponible depuis l'interface.
