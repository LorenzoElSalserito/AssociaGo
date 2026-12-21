# 18. Conformité et audit

Les outils de conformité disponibles aujourd'hui se trouvent dans l'onglet **Paramètres › Registre** : sites, documents institutionnels et échéances de l'association, ainsi que le registre des demandes sur les données personnelles.

**Journal d'activité.** AssociaGo enregistre automatiquement chaque **création**, **modification** et **suppression** des données principales : membres et adhésions, opérations et factures, activités, événements et participants, assemblées et motions, inventaire et prêts, bénévoles, créneaux et remboursements, coupons, budgets prévisionnels, comptes annuels, attestations, communications, profil de l'association, signatures et paramètres de la base de données.

Pour le consulter, ouvrez **Paramètres › Journal d'activité**. Le tableau, de l'entrée la plus récente à la plus ancienne, affiche :
- **Date et heure** de l'opération ;
- **Domaine** (par exemple Membres, Finances, Événements) ;
- **Action** : Création, Modification ou Suppression ;
- **Enregistrement** : le type de donnée et son numéro d'identification ;
- **Détail** : pour les modifications, les noms des champs modifiés.

Vous pouvez filtrer par **Domaine**, **Action** et intervalle de dates (**Du**, **Au**) ; **Effacer les filtres** revient à la liste complète. Les entrées sont réparties en pages de 25.

Ce qui n'est **pas** enregistré :
- les valeurs des champs, ni avant ni après la modification : seulement leurs noms ;
- les mots de passe, codes d'accès, identifiants de la base de données, images des logos et des signatures ;
- l'auteur de l'opération : l'accès se fait par association, pas par utilisateur.

> Chaque association ne voit que son propre journal. Le journal ne se modifie pas depuis l'application et il est supprimé avec l'association.

**Documents exportés.** Chaque PDF et fichier Excel produit par l'application (cartes de membre, reçus, rapports financiers, listes, rapports, procès-verbaux, attestations, comptes annuels, registre des membres) reçoit un numéro au format **ANNÉE-NNNNNN**. Le pied de page de chaque PDF indique les coordonnées de l'association, le numéro de page, l'avertissement de vérifier le document et, à droite, son numéro ainsi que la date et l'heure de génération ; dans les fichiers Excel, les mêmes informations figurent dans la feuille **Avertissement**. Le nom du fichier indique le type, le détail, la date et l'heure, par exemple *recu_42_20261212_213005.pdf*.

Sous le journal d'activité, **Documents exportés** liste les documents du plus récent au plus ancien avec **Numéro**, **Type**, **Nom du fichier** et **Généré le**. Dans **Vérifier un fichier**, choisissez un PDF, un fichier Excel ou CSV : l'application calcule son empreinte numérique (SHA-256) et la compare à celles enregistrées. Si le fichier est identique à un document exporté par l'association, vous voyez son numéro, son type et sa date ; s'il a été modifié, même légèrement, il n'est pas reconnu. Le fichier reste sur l'ordinateur et n'est envoyé à personne.

## 18.1 Sites

Remplissez la ligne du haut et appuyez sur **Ajouter** :
- type : **Siège social**, **Siège opérationnel** ou **Siège projet** ;
- **Nom**, **Adresse**, **Ville** et province (**Prov.**).

Le tableau affiche **Type**, **Nom**, **Adresse** et **Contacts**. La corbeille supprime le site.

> La colonne **Contacts** reste vide : le formulaire n'a pas de champs pour le téléphone et l'email du site.

## 18.2 Documents

Pour archiver les statuts, les règlements et les autres actes :
1. choisissez le type : **Statut**, **Règlement** ou **Pièce jointe** ;
2. saisissez un **Titre** ;
3. sélectionnez le fichier et appuyez sur **Télécharger**.

Le fichier est copié dans le dossier de données d'AssociaGo. Le tableau affiche **Type**, **Titre** et, dans la colonne **Fichier**, le chemin où il est enregistré. La corbeille supprime à la fois la ligne et le fichier copié.

> Le document ne peut être ni ouvert ni téléchargé depuis l'application : pour le consulter, ouvrez le fichier à partir du chemin indiqué.

## 18.3 Échéances

Pour noter des obligations comme les renouvellements d'assurance, les déclarations ou les assemblées obligatoires :
- **Titre** et date d'échéance ;
- catégorie : **Fiscal**, **Juridique**, **Gouvernance**, **Assurances** ou **Autre** ;
- un champ numérique, prérempli à 30 : les jours de préavis.

Appuyez sur **Ajouter**. Le tableau affiche **Titre**, **Date d'échéance**, **Catégorie** et **Statut**. Une fois l'obligation remplie, appuyez sur **Marquer comme terminée** : l'échéance passe à terminée et le bouton disparaît. La corbeille la supprime.

> Les échéances sont un aide-mémoire à consulter manuellement. Les jours de préavis sont enregistrés, mais l'application n'envoie ni avertissements ni notifications, ne signale pas les échéances dépassées et ne recrée pas celles qui sont récurrentes.

> Les suppressions dans cet onglet (sites, documents, échéances) demandent toujours une confirmation, avec le nom de la ligne supprimée, et sont irréversibles.

## 18.4 Demandes sur les données personnelles

Lorsqu'une personne demande à consulter, corriger, effacer, limiter ou recevoir ses données, ou s'oppose à leur utilisation, enregistrez la demande en bas de l'onglet **Paramètres › Registre**, dans le cadre **Demandes sur les données personnelles** :
- **Personne** : qui a fait la demande ;
- **Type** : **Accès**, **Rectification**, **Effacement**, **Limitation**, **Portabilité** ou **Opposition** ;
- **Reçue le** : la date d'arrivée (pas dans le futur) ;
- **Détails** : ce qui est demandé, facultatif.

Appuyez sur **Ajouter**. L'échéance tombe un mois après la réception. Le tableau indique **Reçue le**, **Personne**, **Type**, **Échéance** (ou la date de clôture) et **Statut** : **Ouverte**, **Prolongée**, **En retard** une fois l'échéance passée, **Traitée** ou **Refusée**. Le nombre à côté du titre compte les demandes encore ouvertes.

- **Prolonger** (une seule fois) : indiquez le motif ; l'échéance passe à trois mois après la réception. Le motif doit être communiqué à la personne pendant le premier mois.
- **Clore** : choisissez **Traitée** ou **Refusée** et décrivez ce qui a été fait ; pour une demande refusée, le motif et la règle qui le justifie (par exemple des données que la loi oblige à conserver, comme le registre des membres).
- **Anonymiser maintenant** (administrateur et présidence uniquement, demandes d'effacement uniquement) : si la personne n'a plus d'adhésion active dans aucune association, ses données sont anonymisées tout de suite, sans attendre les 15 ans (voir 18.5). Choisissez la personne, si la demande n'est pas déjà liée à une fiche, vérifiez la suite proposée et appuyez sur **Anonymiser et clore la demande** : la demande devient **Traitée** et le registre des membres garde le nom, comme l'exige la loi.

> Les demandes ne se suppriment pas : le registre montre comment et quand l'association a répondu. Chaque création et modification figure dans le journal d'activité, domaine **Protection des données**. L'application tient le registre ; la réponse elle-même (copie des données, corrections, effacements) se prépare à part.

## 18.5 Conservation des données personnelles

Les personnes qui n'ont plus aucun lien avec une association restent archivées **15 ans** après la fin de leur dernier lien ; leurs données doivent ensuite être anonymisées. La fin du lien est la plus récente parmi : le départ, l'expiration ou le dernier renouvellement de l'adhésion et la dernière inscription à une activité ou à un événement, dans toute association gérée par l'application. Une personne dont l'adhésion est encore active ou suspendue n'est jamais proposée.

Le cadre **Conservation des données personnelles**, en bas de **Paramètres › Registre**, liste les personnes qui ont atteint ce délai avec la date de **Fin du dernier lien**, et compte les invités des événements terminés à la même date. Rien ne se fait tout seul :
1. laissez sélectionnées les personnes à anonymiser (décochez celles qui doivent être conservées plus longtemps) ;
2. cliquez sur **Anonymiser** et, pour confirmer, saisissez le nombre indiqué.

Ce qui se passe :
- le prénom et le nom deviennent un code comme *ANON-000042* ; le code fiscal, les coordonnées, l'adresse, la date et le lieu de naissance sont supprimés ;
- les certificats médicaux et leurs fichiers sont supprimés ; les notes de bénévolat, d'adhésion et d'inscription sont vidées ;
- les invités des événements ne gardent qu'un code et leur inscription, sans nom ni e-mail ;
- la fiche de la personne ne peut plus être modifiée.

Ce qui reste : le **registre des membres**, obligatoire selon la loi, avec les noms ; les écritures comptables et les reçus ; le journal d'activité, où l'opération apparaît comme **Anonymisation**.

> L'anonymisation est irréversible. Les sauvegardes déjà créées contiennent les anciennes données jusqu'à ce que la rotation les remplace.
