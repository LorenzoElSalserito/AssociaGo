# 10. Paramètres et base de données

Les **Paramètres** s'ouvrent depuis la barre latérale ou depuis le menu du profil, en haut à droite. Les onglets sont : **Profil de l'association**, **Finance**, **Général**, **Registre**, **Signatures**, **Base de données**, **Suite**, **Assistants IA**, **Journal d'activité**, **Utilisateurs** et **Mon compte**. Les onglets que votre rôle ne peut pas utiliser ne s'affichent pas (voir 10.7).

## 10.1 Profil de l'association

Pour modifier les données, appuyez sur **Modifier le profil** puis, une fois terminé, sur **Enregistrer les modifications**.
- **Identité** : Nom de l'association, Type, Code fiscal, Numéro de TVA, Date de fondation.
- **Contacts** : Email, Téléphone, Adresse, Ville, Province, Code postal.
- **Organigramme** : Président, Vice-Président, Secrétaire, Trésorier. Ces noms figurent sur les documents officiels : comptes annuels et signataires des attestations.
- **Documents** : Chemin/lien statut et Chemin/lien règlement.
- **Logo de l'association** : appuyez sur **Télécharger nouveau** et choisissez un PNG ou un JPG. 500×500 px est recommandé.
- **Configuration** : Format du numéro de membre (`YYYY` pour l'année, `####` pour le numéro progressif) et Cotisation de base.

> Le format de carte et la cotisation de base sont enregistrés, mais le formulaire de membre ne les applique pas encore automatiquement (voir chapitre 2).

## 10.2 Finance

Vous y gérez les **Méthodes de paiement** avec **Ajouter une méthode** :
- **Nom de la méthode** ;
- **Type** : Espèces, Virement bancaire, Paiement en ligne, Autre ;
- **Actif**, c'est-à-dire si la méthode est disponible dans les opérations ;
- **Appliquer la commission**, avec **Commission fixe (€)** et/ou **Commission en pourcentage (%)**.

Chaque méthode peut être modifiée ou supprimée.

## 10.3 Général

- **Langue** : Italiano, English, Deutsch, Español, Français, Nederlands, Polski et Português, chacune écrite dans sa propre langue.
- **Thème** : Clair ou Sombre. Le choix s'applique après **Enregistrer les préférences**. Le bouton soleil/lune de la barre supérieure change le thème instantanément.
- **Zoom de l’interface** : 25 %, 50 %, 75 %, 100 %, 125 %, 150 % ou 200 %. Il s'applique immédiatement et est mémorisé. Sur les très petits écrans, ou avec un zoom important, des barres de défilement apparaissent quand la fenêtre ne suffit pas : rien n'est coupé.
- **Densité** : *Compacte* (par défaut) affiche plus de lignes dans les tableaux ; *Confortable* laisse plus d’espace entre les lignes. Elle s'applique immédiatement et est mémorisée.
- **Gestion des données** : **Sauvegarder maintenant** (voir 10.6).
- **Infos app** : version, licence, avertissements, **Signaler un bug** (ouvre un email déjà rempli avec la version) et l'encadré **Soutenir AssociaGo** avec **Soutenir par un don**.
- Le bouton **Soutenir AssociaGo** (le cœur en bas de la barre latérale) ouvre à tout moment l'invitation à un don volontaire, avec les montants suggérés ; fermez-la avec **Échap** pour continuer à travailler.

## 10.4 Registre, Signatures et Journal d'activité

- **Registre** : sites, documents et échéances de l'association (voir chapitre 18).
- **Signatures** : les signatures institutionnelles (voir chapitre 16).
- **Journal d'activité** : la liste des créations, modifications et suppressions de données, avec des filtres par domaine, action et dates (voir chapitre 18).

## 10.5 Base de données

AssociaGo peut fonctionner avec deux types de base de données :

| | **SQLite local** (par défaut) | **MariaDB distant** |
|---|---|---|
| Où sont les données | Dans un fichier sur l'ordinateur | Sur un serveur MariaDB de votre organisation |
| Usage typique | Un seul poste | Plusieurs postes sur les mêmes données |
| Configuration | Aucune | Hôte, port, base de données, utilisateur, mot de passe |

L'encadré du haut indique la base de données utilisée : **Actif : SQLite local** ou **Actif : MariaDB**.

### Connecter une base de données MariaDB
1. Demandez à l'administrateur une **base de données vide et dédiée** et un utilisateur ayant les droits de lecture, d'écriture et de création de tables.
2. Effectuez une sauvegarde (voir 10.6).
3. Activez **Utiliser une base de données distante** et remplissez **Hôte**, **Port** (en général 3306), **Nom de la base de données**, **Nom d'utilisateur** et **Mot de passe**.
4. Si le serveur le prévoit, activez **Utiliser une connexion SSL**. AssociaGo vérifie le certificat du serveur.
5. Appuyez sur **Tester la connexion**. AssociaGo ouvre la connexion et essaie d'écrire puis de relire une donnée temporaire. En cas de succès, « Connexion vérifiée : lecture et écriture réussies. » apparaît.
6. Appuyez sur **Enregistrer les paramètres de la base de données**. L'enregistrement refait la vérification : si les identifiants sont erronés, la configuration n'est pas enregistrée.
7. **Fermez et rouvrez AssociaGo.** La nouvelle connexion ne s'active qu'à la réouverture.

À la première ouverture sur une base vide, AssociaGo crée les tables et affiche le formulaire de premier démarrage (chapitre 1) pour créer l'association sur le serveur.

### À savoir
- **Les données ne sont pas transférées.** SQLite local et MariaDB restent deux archives séparées. Pour transférer les membres de l'une à l'autre, utilisez l'export et l'import CSV/JSON (chapitre 2).
- Pour revenir à SQLite, désactivez **Utiliser une base de données distante**, enregistrez et rouvrez l'application. Les données locales sont toujours là.
- Le mot de passe de la base n'est plus jamais affiché. Si vous laissez le champ vide et ne changez ni l'hôte, ni l'utilisateur, ni la base, le mot de passe enregistré reste valable.
- Les erreurs de connexion n'affichent ni adresses internes ni identifiants.

## 10.6 Sauvegarde

**Sauvegarder maintenant** (Paramètres › Général) enregistre une copie de la base de données dans le dossier `backups` des données d'AssociaGo (`~/.associago/backups` par défaut). À la fin, le chemin du fichier s'affiche.

- **SQLite** : une copie cohérente de la base (`.db`), créée même pendant l'utilisation de l'application.
- **MariaDB** : un instantané au format JSON (`.json`) de toutes les tables.

La sauvegarde ne comprend que la base de données : les logos et les fichiers externes ne sont pas inclus.


### Sauvegarde automatique

Dans **Paramètres › Général**, sous **Sauvegarder maintenant**, le cadre **Sauvegarde automatique** copie la base de données tout seul :
- **Fréquence** : **Chaque jour**, **Chaque semaine** ou **Désactivée** ;
- **Copies à conserver** : de 1 à 60 ; au-delà, les copies automatiques les plus anciennes sont supprimées.

Appuyez sur **Enregistrer**. En dessous s'affichent la date de la dernière copie, celle de la prochaine et le nombre de copies conservées. Les copies automatiques sont rangées dans `backups` avec un nom qui commence par `associago_auto_…` ; les sauvegardes manuelles et celles faites avant une mise à jour ne sont jamais supprimées.

La première copie arrive une dizaine de minutes après le démarrage, puis à la fréquence choisie, tant que l'application est ouverte. Avec une base de données locale, la sauvegarde automatique est active chaque jour, avec 7 copies, jusqu'à ce que vous la modifiiez ; avec un serveur MariaDB, elle est désactivée, car les sauvegardes relèvent du serveur. Si une copie échoue, un avertissement s'affiche : vérifiez l'espace libre et les droits du dossier des données.

### Copie distante

Toujours dans **Paramètres › Général**, le panneau **Copie distante** envoie une copie des sauvegardes et des documents exportés hors de l'ordinateur. Dans **Où copier**, choisissez :
- **Serveur WebDAV (Nextcloud, ownCloud, NAS, pCloud, Koofr…)** : votre propre serveur ou un service qui parle WebDAV. Choisissez le vôtre dans **Service** et complétez l'**Adresse WebDAV**, puis **Nom d'utilisateur** et **Mot de passe d'application** (de préférence un mot de passe créé pour l'application dans les réglages du serveur). L'adresse doit commencer par `https://` ; `http://` n'est admis que sur cet ordinateur ou le réseau local. Si le serveur utilise un certificat fait maison, **Tester la connexion** affiche son empreinte. Comparez-la avec celle du serveur et cochez **Je fais confiance à ce certificat**.
- **Dossier synchronisé d'un cloud (Google Drive, OneDrive, Dropbox, iCloud Drive…)** : choisissez le dossier que l'application de votre cloud synchronise, parmi ceux trouvés sur l'ordinateur ou avec **Parcourir…**. AssociaGo écrit seulement des fichiers sur le disque. L'application du cloud les envoie, sans mot de passe ni accès à donner à AssociaGo.

Dans **Dossier de destination** (en général `Suite`), AssociaGo utilise uniquement `Suite/AssociaGo` : les sauvegardes vont dans `backups`, les documents dans un dossier par association et par année. Choisissez **Copier les sauvegardes** et **Copier les documents exportés**, appuyez sur **Tester la connexion** puis sur **Enregistrer et activer**.

La copie démarre après la sauvegarde ou l'export et ne les ralentit pas. À côté de chaque fichier se trouve un fichier `.sha256` avec son empreinte ; un fichier portant le même nom n'est jamais écrasé. Le serveur garde autant de copies automatiques que l'ordinateur ; rien d'autre n'est supprimé. Si une copie échoue, le panneau l'indique et la sauvegarde est retentée au contrôle suivant. **Suspendre les copies** les arrête ; **Oublier le serveur** supprime les réglages et le mot de passe sans toucher aux fichiers déjà copiés. Le mot de passe est enregistré chiffré et n'est jamais affiché.

### Exporter la base de données

**Exporter la base de données** (même onglet) télécharge une copie cohérente de la base où vous le souhaitez : un fichier `.db` pour SQLite, un instantané `.json` pour MariaDB. C'est la façon sûre de transférer les données sur un autre ordinateur : ne copiez pas à la main le fichier en cours d'utilisation.

### Restaurer depuis une sauvegarde

**Restaurer depuis une sauvegarde…** (base locale SQLite uniquement) remplace les données actuelles par celles d'un fichier `.db` d'AssociaGo, étape par étape :

1. Choisissez le fichier. AssociaGo le vérifie avant de modifier quoi que ce soit : ce doit être une base AssociaGo intacte et pas plus récente que la version installée. Un fichier endommagé, étranger ou plus récent est refusé avec le motif.
2. Une fenêtre indique le contenu du fichier (associations, personnes, version des données). Annulez ou confirmez.
3. À la confirmation, AssociaGo enregistre une copie des données actuelles dans `backups` (fichier `pre-restore_…`), arrête le service interne, remplace la base et le redémarre. La restauration est notée dans le journal d'activité.
4. Si le service ne redémarre pas avec les données restaurées, AssociaGo remet de lui-même les données précédentes et vous le signale.

À la fin, appuyez sur **Recharger AssociaGo** et reconnectez-vous. L'instantané JSON de MariaDB sert d'archive et ne se restaure pas depuis l'interface.

### Mises à jour et copie automatique

Quand une nouvelle version d'AssociaGo doit mettre à jour la base de données, elle enregistre d'abord d'elle-même une copie de vos données dans `backups` (fichiers `pre-migration_…` ; les cinq dernières sont conservées). Si la copie échoue, la mise à jour ne démarre pas et vos données restent inchangées.

Si la mise à jour échoue, la modification est annulée et vos données ne changent pas. AssociaGo ouvre une fenêtre avec quatre choix :

- **Restaurer la copie d'avant la mise à jour** : remet vos données dans l'état d'avant la mise à jour, pour revenir à la version précédente d'AssociaGo. La base de données actuelle reste dans `backups` (fichier `failed-upgrade_…`).
- **Ouvrir le dossier des journaux** : affiche les fichiers journaux.
- **Exporter le diagnostic** : enregistre un fichier texte à envoyer au support, avec les versions, l'erreur et les lignes d'avertissement du journal ; les adresses e-mail, codes fiscaux, IBAN, numéros et valeurs entre guillemets sont retirés.
- **Quitter**.

## 10.7 Utilisateurs et rôles

Chaque personne qui travaille pour l'association a son propre compte : elle se connecte avec son nom d'utilisateur et son mot de passe, et le **Journal d'activité** indique qui a fait chaque modification (colonne **Qui**), y compris les connexions, les déconnexions et les tentatives échouées.

### Mon compte
**Mon compte** (dans le menu du profil ou parmi les onglets des **Paramètres**) affiche votre nom, votre nom d'utilisateur et votre rôle. Pour changer de mot de passe, saisissez l'actuel puis deux fois le nouveau, d'au moins 10 caractères. Les connexions mémorisées avec *Rester connecté* devront être refaites.

### Gérer les utilisateurs
L'onglet **Utilisateurs** est réservé aux administrateurs.
- **Nouvel utilisateur** : prénom et nom, nom d'utilisateur, rôle et un mot de passe provisoire d'au moins 10 caractères. Communiquez-le à la personne : à sa première connexion, elle en choisira un.
- Le bouton crayon change le nom et le rôle ; le nom d'utilisateur reste le même. Le nouveau rôle s'applique aussitôt, même à une personne déjà au travail.
- Le bouton clé attribue un nouveau mot de passe provisoire et ferme les sessions ouvertes de la personne.
- **Désactiver** ferme aussitôt les sessions de la personne et l'empêche de se connecter ; **Réactiver** lui rend l'accès. Les comptes ne sont jamais supprimés, ainsi le journal conserve les noms.
- Vous ne pouvez ni changer votre propre rôle ni désactiver votre propre compte : un autre administrateur doit le faire. Il reste toujours au moins un administrateur actif.

### Rôles
| Rôle | Ce qu'il permet |
|---|---|
| Administrateur | Tout, y compris les utilisateurs, les sauvegardes et la base de données. |
| Présidence | Toutes les données et tous les réglages de l'association, et le journal des modifications ; ni utilisateurs ni base de données. |
| Secrétariat | Membres, certificats médicaux, confidentialité, activités, événements, assemblées et communications. |
| Trésorerie | Recettes et dépenses, budgets, comptes annuels, moyens de paiement et remboursements des bénévoles. |
| Opérateur | Activités, événements, présences, inventaire et bénévoles ; consulte le reste. |
| Réviseur | Consulte tout, y compris la confidentialité et le journal des modifications ; ne modifie rien. |
| Lecture seule | Consulte les données de l'association ; ne modifie rien. |

Chaque rôle consulte les données de l'association, avec quelques exceptions : les certificats médicaux ne sont visibles que par l'administrateur, la présidence et le secrétariat ; les demandes de confidentialité et la conservation des données aussi par le réviseur ; le journal d'activité par l'administrateur, la présidence et le réviseur. Les utilisateurs et la base de données restent aux administrateurs. Avec les rôles réviseur et lecture seule, un bandeau en haut rappelle que les données se consultent sans se modifier. AssociaGo vérifie le rôle à chaque opération : une action que le rôle ne permet pas est refusée même si elle est lancée autrement.

## 10.8 Suite : lien avec LibrePM

L'onglet **Suite** (administrateurs uniquement) lie l'association à LibrePM, ouvert sur le même ordinateur ou, quand le réseau local est activé, sur un autre ordinateur du même réseau. Les deux applications n'échangent que des références (code, nom et état des projets, événements, activités) ; numéros fiscaux, coordonnées et données de santé ne quittent jamais AssociaGo. Chacune continue de fonctionner seule.

Appuyez sur **Lier et importer** et suivez les étapes :
1. **Liez les deux applications** : affichez un code à saisir dans LibrePM, ou saisissez ici le code affiché par LibrePM. Le code ne sert qu'une fois, pendant cinq minutes ; après cinq codes erronés, il faut attendre cinq minutes.
2. **Récupérez les données de LibrePM** : AssociaGo lit ce que LibrePM contient déjà et vous demande quels types revoir.
3. Chaque donnée choisie devient une étape dans **Compléter les données** : **Lier** à une personne du registre (celle qui porte le même nom est suggérée) ou **Garder comme référence**. Rien n'est fusionné tout seul.

Le cadre indique à qui l'association est liée, le dernier contact et les avis en attente. Si LibrePM reste fermé longtemps, un avis non remis apparaît dans **Compléter les données** avec **Réessayer**. **Supprimer le lien** met fin à la connexion : les données de chaque application restent où elles sont. Les liens et leur suppression apparaissent dans le **Journal d'activité**, domaine **Suite**.

### Sur le réseau local

Si LibrePM se trouve sur un autre ordinateur du même réseau, une personne administratrice active **Réseau local** en bas de l'onglet **Suite** : elle choisit l'adresse de cet ordinateur, garde le port conseillé (47811) ou en choisit un autre, lit l'avertissement et appuie sur **Activer le réseau local**. L'interrupteur vaut pour toute l'installation et reste désactivé tant que personne ne l'active. AssociaGo répond alors aux autres ordinateurs uniquement pour la suite, par une connexion chiffrée, et uniquement à une application liée par un code.

Pour lier les applications, affichez le code comme d'habitude : le cadre indique aussi l'adresse et l'**empreinte** du certificat de cet ordinateur, à saisir et à comparer dans LibrePM. Pour saisir plutôt ici le code de LibrePM, entrez l'adresse https qu'affiche LibrePM, appuyez sur **Lire l'empreinte** et comparez-la groupe par groupe avec celle qu'affiche LibrePM : si un seul caractère diffère, ne liez pas les applications. Dès lors, chaque application ne fait confiance qu'au certificat comparé. Si le certificat de l'autre application change, le cadre le signale et rien n'est échangé tant que vous n'avez pas supprimé le lien puis lié à nouveau les applications.

Le certificat dure cinq ans, et un mois avant son expiration le cadre vous prévient. **Nouveau certificat** le remplace et met fin aux liens établis sur le réseau local avec l'ancien, que vous refaites ensuite. L'activation, la désactivation et chaque nouveau certificat apparaissent dans le **Journal d'activité**.

## 10.9 Assistants IA

Un assistant IA installé sur cet ordinateur (Claude Code, Claude Desktop, Codex, Gemini CLI ou un autre qui utilise MCP) peut lire les données de l'association et préparer des brouillons. La fonction est **désactivée** tant qu'un administrateur ne l'active pas, et AssociaGo ne démarre jamais un assistant de lui-même.

> Ce qu'un assistant lit est envoyé à l'entreprise qui le gère. Avant d'activer la fonction, vérifiez que l'association est d'accord.

### Activer la fonction
Un administrateur ouvre **Paramètres › Assistants IA** et active **Autoriser les assistants IA dans cette association**. L'interrupteur **Autoriser aussi les noms, coordonnées et textes libres** est distinct : sans lui, un assistant voit les dates, lieux, états, totaux et le nombre de membres, mais pas les personnes. La désactivation vaut aussitôt pour tous et retire aussi l'autorisation sur les données de personnes.

Les codes fiscaux, certificats médicaux, demandes sur les données personnelles, opérations détaillées, votes et présences ne sortent jamais d'AssociaGo, quel que soit votre choix.

### Connecter un assistant
Chaque utilisateur crée ses propres connexions :
1. Cliquez sur **Nouvelle connexion** et choisissez l'assistant.
2. Choisissez ce qu'il **Peut lire** et ce qu'il **Peut créer**. Seuls les éléments permis par votre rôle s'affichent.
3. Choisissez la **Durée** (7, 30, 90 ou 365 jours) et cliquez sur **Créer la connexion**.
4. Cliquez sur **Copier** et collez le texte à l'endroit indiqué. Il contient la clé, qui ne pourra plus être affichée : si vous la perdez, révoquez la connexion et créez-en une autre.

L'assistant fonctionne tant qu'AssociaGo est ouvert. Les événements et communications qu'il crée sont toujours des **brouillons** : vérifiez-les vous-même, puis confirmez-les ou envoyez-les. Une échéance créée par un assistant est une échéance ouverte ordinaire.

**Révoquer** ferme aussitôt une connexion. Un changement de mot de passe les ferme toutes aussi ; si votre rôle change, les droits perdus cessent de valoir. Chaque lecture, création ou demande refusée apparaît dans le **Journal d'activité**, domaine **Assistants IA**, avec le nom de la connexion.
