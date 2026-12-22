# 1. AssociaGo : introduction, accès et interface

**AssociaGo** est le logiciel de gestion de bureau pour associations (APS, ASD, ODV, ETS). Les données restent dans une base de données locale SQLite, ou dans une base de données MariaDB de votre organisation (voir chapitre 10).

Ce manuel décrit les fonctions telles qu'elles existent dans l'application. Lorsqu'une fonction n'est que partielle, c'est indiqué.

## 1.1 Premier démarrage et accès

### Premier démarrage : configurer l'association
S'il n'existe encore aucune association sur l'ordinateur, AssociaGo ouvre le formulaire **Configurer une nouvelle association**, divisé en deux sections :

1. **Informations de l’association** : *Nom de l'association*, *Type* (APS, ASD, ODV, ETS, Autre) et *Code fiscal*. Sous le champ apparaît le format attendu pour la langue choisie : pour l'italien, 11 chiffres.
2. **Accès administrateur** : votre *Prénom et nom*, le *Nom d'utilisateur* avec lequel vous vous connecterez (de 3 à 64 caractères : lettres minuscules, chiffres, point, tiret ou tiret bas), l'*Email administrateur* et le *Mot de passe de l'administrateur*, d'au moins 10 caractères. L'icône en forme d'œil affiche ou masque le mot de passe.

Cochez **Rester connecté** pour vous connecter automatiquement la prochaine fois, puis appuyez sur **Initialiser la base de données**. Si un champ manque ou n'est pas valide, un récapitulatif des erreurs s'affiche et rien n'est créé. Ensuite, vous entrez directement dans l'application en tant qu'administrateur.

### Accès
Aux démarrages suivants, vous voyez **Sélectionner l'association** avec les associations déjà utilisées sur cet ordinateur. Vous pouvez les sélectionner à la souris ou au clavier (Tab, puis Entrée).

- Choisissez l'association, saisissez votre **Nom d'utilisateur** et le mot de passe, puis appuyez sur **Connexion**. Le nom d'utilisateur de la dernière connexion sur cet ordinateur est déjà rempli.
- Chaque personne a son propre compte, avec un rôle qui détermine ce qu'elle peut modifier (voir 10.7).
- Si un administrateur vous a donné un mot de passe provisoire, vous choisissez le vôtre à la première connexion (**Choisissez votre mot de passe**) avant d'entrer.
- **Rester connecté** mémorise la connexion sur cet ordinateur pendant 30 jours : la prochaine fois, vous entrez sans mot de passe. **Déconnexion** ou un changement de mot de passe l'annulent.
- Après 30 minutes sans activité, la session expire et vous revenez à l'écran de connexion.
- Après cinq tentatives erronées d'affilée, la tentative suivante doit attendre 30 secondes ; l'attente double à chaque nouvelle erreur, jusqu'à 15 minutes.
- **Ajouter une autre association** rouvre le formulaire de configuration.
- L'icône de corbeille retire l'association de la liste de cet ordinateur, après confirmation. Les données de la base ne sont pas supprimées.
- En haut à droite se trouve le bouton de langue, avec un globe et le code de la langue utilisée (par exemple FR). Il ouvre un menu des huit langues, chacune écrite dans sa propre langue : Italiano, English, Deutsch, Español, Français, Nederlands, Polski, Português. La langue utilisée est cochée. Vous pouvez aussi l'utiliser au clavier : les flèches parcourent la liste, Entrée choisit, Échap ferme le menu, et taper une lettre amène à la langue qui commence par cette lettre.

Au démarrage, AssociaGo vérifie les associations de la liste et retire celles qui n'existent plus dans la base de données utilisée, par exemple après le passage à une autre base.

### Depuis une version précédente : votre compte personnel
Les associations créées avec les versions précédentes utilisaient un seul mot de passe pour tous. À la première connexion après la mise à jour, l'écran l'indique : saisissez ce mot de passe comme d'habitude, puis **Créez votre compte personnel** s'ouvre. Indiquez *Prénom et nom*, *Nom d'utilisateur* et un mot de passe d'au moins 10 caractères, deux fois, puis appuyez sur **Créer le compte et se connecter**. Ce premier compte est administrateur ; dès lors, l'ancien mot de passe n'ouvre plus rien. Les données de l'association restent en place. Vous ajoutez les autres personnes dans **Paramètres › Utilisateurs** (voir 10.7).

### Récupération du mot de passe
Appuyez sur **Mot de passe oublié ?** sur l'écran du mot de passe. La procédure s'ouvre aussi d'elle-même après deux tentatives erronées.

1. **Ces associations sont-elles les vôtres ?** Choisissez l'association et confirmez avec **Oui**.
2. Saisissez le **code fiscal de l'association** et appuyez sur **Continuer**.
3. Choisissez l'administrateur dont vous récupérez l'accès et saisissez deux fois le nouveau mot de passe (au moins 10 caractères).
4. **Réinitialiser le mot de passe** enregistre le nouveau mot de passe et vous connecte aussitôt. Les connexions mémorisées de ce compte sont annulées.

La récupération concerne seulement les administrateurs : avec un autre rôle, demandez un mot de passe provisoire à un administrateur. Pour une association qui utilise encore le mot de passe unique, l'étape 3 demande seulement le nouveau mot de passe ; après la connexion, vous créez votre compte personnel.

> La récupération s'appuie sur le code fiscal enregistré. Quiconque a accès à l'ordinateur et connaît le code fiscal peut réinitialiser le mot de passe d'un administrateur : protégez le compte du système d'exploitation.

## 1.2 Interface

### Navigation
La barre latérale regroupe les sections en *Vue générale*, *Personnes*, *Activités*, *Administration*, *Gouvernance* et *Assistance*. Le bouton en bas la réduit, en ne laissant que les icônes, puis la déploie à nouveau. Toujours en bas se trouve la version de l'application. Dans une fenêtre étroite ou avec un zoom important, la barre n'affiche que les icônes (le nom apparaît au survol) ; dans les fenêtres les plus étroites, elle reste en icônes et le bouton du bas l'ouvre en entier au-dessus de la page ; Échap ou un clic à côté la ferme. Au clavier, passez d'un élément à l'autre avec les flèches, Début et Fin. La barre supérieure indique où vous êtes (association et section) au-dessus du titre de la page. En haut de la barre latérale figure l'association sur laquelle vous travaillez ; si vous en utilisez plusieurs sur cet ordinateur, **Changer d'association** vous ramène à l'écran de connexion pour en choisir une autre (dans chacune, vous vous connectez avec votre compte). Sur chaque page, les boutons d'action tiennent sur une seule ligne, l'action principale en premier ; quand la place manque, les autres passent dans le menu **Plus d'actions** (le bouton aux trois points). Dans les listes, pendant une recherche, le nombre de lignes restantes s'affiche à côté du champ (par exemple « 3 sur 12 ») ; si la recherche ne trouve rien, **Effacer les filtres** rétablit la liste complète. Au clavier, appuyez sur Tab à l'ouverture pour activer **Aller au contenu**.

### LibrePM
Si LibrePM est aussi installé sur le même ordinateur, **Ouvrir LibrePM** apparaît sous le nom de l'association : il démarre LibrePM ou l'affiche au premier plan. Si LibrePM n'est pas installé, le bouton n'apparaît pas. Les liens `associago://` ouverts depuis LibrePM ou d'autres programmes mènent à la fiche indiquée, après la connexion.

### Recherche de fonctions (palette de commandes)
Appuyez sur **Rechercher une fonction** dans la barre supérieure ou sur <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> sur macOS). Tapez le nom d'une section, ou « Nouveau membre » pour ouvrir directement le formulaire d'inscription. Utilisez les flèches pour vous déplacer, Entrée pour ouvrir et Échap pour fermer.

### Listes
Les listes des membres, le registre des membres et les listes des bénévoles, présences, activités, événements, assemblées, de l’inventaire et des coupons, ainsi que les opérations des finances, les attestations délivrées, les messages et les participants d’un événement, fonctionnent toutes de la même manière :
- cliquez sur l'en-tête d'une colonne pour trier ; un second clic inverse l'ordre. Les membres sont triés par nom de famille, le registre par numéro, les événements, les assemblées, les présences, les opérations, les attestations et les messages du plus récent au plus ancien ;
- au-delà de 25 lignes, choisissez en bas de la liste le nombre de lignes par page (25, 50 ou 100) et passez d'une page à l'autre avec les flèches ;
- le nom ouvre la fiche, au clavier aussi avec <kbd>Tab</kbd> et <kbd>Entrée</kbd>. L'ordre et la page sont conservés quand vous revenez à la liste.

### Thème clair et sombre
Le bouton soleil/lune de la barre supérieure change le thème et le mémorise. Vous pouvez aussi le choisir dans **Paramètres › Général** : là, le choix doit être confirmé avec **Enregistrer les préférences**.

### Menu du profil
Le cercle avec les initiales, en haut à droite, affiche votre nom, votre rôle et l'association. Il contient :
- **Mon compte** : votre nom, votre nom d'utilisateur, votre rôle et le changement de votre mot de passe (voir 10.7) ;
- **Paramètres** ;
- **Infos app** : version, licence AGPLv3, avertissements et le bouton **Soutenir par un don** ;
- **Déconnexion**, qui ferme la session. Si vous aviez choisi *Rester connecté*, cette connexion automatique est supprimée.

### Connexion avec le moteur de données
AssociaGo utilise un moteur local qui démarre avec l'application.
- Si le moteur ne répond pas au démarrage, un écran avec **Réessayer** apparaît.
- Si la connexion s'interrompt pendant le travail, l'avertissement « Serveur indisponible » apparaît avec **Réessayer**. Les lectures sont répétées, les enregistrements non : avant de répéter un enregistrement, vérifiez s'il avait déjà abouti.

## 1.3 Tableau de bord

Le **Tableau de bord** est la première page après la connexion.

### Indicateurs principaux
Trois cartes, chacune avec un lien vers sa section :
1. **Membres actifs** : nombre de membres au statut *actif* et nombre de nouveaux membres du mois en cours. Le statut est celui enregistré sur l'adhésion : la date d'échéance n'est pas revérifiée automatiquement.
2. **Solde de trésorerie** : recettes moins dépenses enregistrées dans Finance, avec le total des recettes (vert) et des dépenses (rouge) du mois en cours.
3. **Événements à venir** : événements futurs non annulés, avec le nom et la date du prochain.

### Activités récentes
Affiche les 5 dernières opérations : nouveaux membres, paiements, événements. **Voir tout** en affiche jusqu'à 20. La flèche à côté de chaque ligne ouvre la section correspondante.

### Actions rapides
- **Inscrire un nouveau membre** ouvre le formulaire d'inscription.
- **Créer un événement** ouvre le formulaire de nouvel événement.
- **Enregistrer un paiement** mène à Finance.

Si les données ne se chargent pas, un message avec **Réessayer** apparaît.

### Manuel
Ce manuel s'ouvre depuis l'entrée **Manuel de l'utilisateur** de la barre latérale et suit la langue de l'interface.

## 1.4 Installation et mises à jour

Téléchargez AssociaGo uniquement depuis la page officielle des versions du projet. Pour l'instant, les paquets pour Windows et macOS ne sont pas signés numériquement : le système ne reconnaît pas l'éditeur et affiche un avertissement à la première ouverture. C'est normal ; voici comment continuer.

### Windows
1. Lancez le programme d'installation (`.exe`).
2. Si **Windows a protégé votre ordinateur** s'affiche, choisissez **Informations complémentaires**.
3. Choisissez **Exécuter quand même**.

### macOS
1. Téléchargez le fichier `.dmg` (`arm64`, pour les Mac à puce Apple, M1 ou ultérieure ; les Mac Intel ne sont pas pris en charge), ouvrez-le et faites glisser AssociaGo dans le dossier **Applications**.
2. Ouvrez AssociaGo. Si macOS indique qu'il ne peut pas vérifier le développeur, choisissez **Terminé** (ou **OK**).
3. Ouvrez **Réglages Système › Confidentialité et sécurité**, faites défiler jusqu'au message concernant AssociaGo, choisissez **Ouvrir quand même** et confirmez avec le mot de passe du Mac.

Si macOS indique plutôt qu'AssociaGo « est endommagé et ne peut pas être ouvert », ouvrez le **Terminal**, exécutez `xattr -cr /Applications/AssociaGo.app` puis rouvrez l'app.

Il suffit de le faire une fois : ensuite AssociaGo s'ouvre normalement. Après une mise à jour, l'avertissement peut réapparaître une fois.

### Linux
- **AppImage** : rendez le fichier exécutable (*Propriétés › Permissions* dans le menu du fichier, ou `chmod +x associago_v*.AppImage`) puis lancez-le.
- **Debian, Ubuntu et dérivées** : `sudo apt install ./associago_v*.deb`
- **Fedora, openSUSE et dérivées** : `sudo dnf install ./associago-desktop-*.x86_64.rpm` (sous openSUSE `sudo zypper install --allow-unsigned-rpm ./associago-desktop-*.x86_64.rpm`).

### Mettre à jour
Installez la nouvelle version par-dessus l'ancienne : vos données et réglages sont conservés. Avant de modifier la structure de la base de données, AssociaGo en enregistre lui-même une copie.
