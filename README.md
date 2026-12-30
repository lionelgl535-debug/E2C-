# Portail de paiement E²C

[Ouvrir la démo E²C](https://e2c-demo.pages.dev/)

Cette démonstration fonctionne avec un compte fictif et douze factures dont huit anciennes factures soldées. Elle ne connaît aucun compte client et n’effectue aucune opération financière. Le site public d’E²C reste inchangé.

## Essai

Ouvrir `dist/index.html` dans un navigateur ou servir le dossier `dist/` sur un serveur de test privé. Les fichiers du site et la police sont inclus. Le sélecteur FR / EN et l’aide se trouvent en haut à droite de la page, hors du formulaire. Les boutons de connexion et d’inscription se trouvent en bas du formulaire. Avec la réduction des animations activée sur l’appareil, le décor reste fixe. Le panorama est inclus dans le site. Pour le régénérer, exécuter `node tools/twilight.cjs` avec le module `sharp` disponible.

Le formulaire s’ouvre sur « Mon branchement ». Cliquer sur « Utiliser un exemple » puis « Continuer » pour accéder au solde avec le numéro de branchement fictif `0000 00 0001`. La page « Mon espace E²C » affiche le titulaire fictif Grâce Mabiala, la facture en cours, les dettes et le solde. « Mes transactions » présente les douze dernières factures, de la plus récente à la plus ancienne. Les huit factures fictives déjà soldées ne modifient pas le solde initial. Chaque versement est daté et possède un reçu PDF. « Versements précédents » permet de retrouver les paiements partiels sur une même facture. Un versement groupé donne accès au même reçu depuis chacune des factures concernées. « Voir tous les versements » affiche chaque paiement une seule fois. Cliquer sur « Payer ma facture » pour accéder au choix du montant. Ce compte démarre à 85 867 FCFA, dont 70 000 FCFA de dettes et 15 867 FCFA pour la facture en cours.

« Me connecter » et « M’inscrire » permettent de simuler une session avec le profil fictif, sans mot de passe ni création de compte réel. Ces fenêtres proposent aussi « Mes versements » et « Assistance ». La session se termine au rechargement de la page ou via « Mon compte » puis « Me déconnecter ». Le paiement reste accessible sans connexion.

Pour tester la récupération, cliquer sur « N° branchement oublié ? » et choisir « Utiliser le 06 000 00 00 ». Cliquer sur « Retrouver mon numéro » puis « Utiliser ce numéro » pour remplir le champ. Seul cet exemple est reconnu. Aucun SMS n’est envoyé et aucun numéro de téléphone n’est transmis ni sauvegardé.

1. Choisir toutes les factures, la facture en cours, les dettes antérieures ou une période antérieure précise. Saisir un montant libre en francs entiers ou utiliser un montant proposé. Le bouton « Tout régler » remplit le montant restant pour la sélection. Avec « Facture en cours », les dettes antérieures restent inchangées.
2. Lire la répartition et le solde prévisionnel puis saisir un numéro fictif. Le préfixe 06 présélectionne MTN MoMo, 04 et 05 présélectionnent Airtel Money. Cette suggestion reste modifiable et ne confirme pas l’existence d’un portefeuille. Si le préfixe est inconnu, choisir manuellement un opérateur. À l’étape 3, le champ « Numéro Mobile Money » est facultatif pour la démo. Tester avec neuf chiffres fictifs, par exemple `06 000 00 00`. L’indicatif +242 est déjà affiché. Le numéro est vérifié localement puis effacé en quittant l’étape. Il ne figure ni dans l’historique ni sur le reçu. Dans cette simulation, le plus ancien impayé est réglé en premier pour les paiements groupés. Un versement ciblé se limite au reste à payer de la facture choisie.
3. Simuler un versement de 5 000 FCFA sur toutes les factures. Les frais de 3,5 % ajoutent 175 FCFA, soit un total de 5 175 FCFA. Seuls les 5 000 FCFA sont affectés aux factures. Le solde passe à 80 867 FCFA. Le premier impayé passe de 7 867 à 2 867 FCFA.
4. Répéter avec 5 000 FCFA. Le premier impayé est soldé et 2 133 FCFA sont affectés au suivant, dont le solde est de 13 734 FCFA. Le compte totalise alors 75 867 FCFA à régler, dont 60 000 FCFA d’impayés.
5. Après chaque versement, l’étape 4 « Fiche » indique « Payé » pour le versement simulé. Utiliser « Télécharger le reçu » pour obtenir le récapitulatif PDF, le nom du client, le montant versé et le solde restant. Le lien « Mon solde » permet de faire un autre versement. Ouvrir « Mes versements » puis choisir une opération pour retrouver son reçu et le solde au moment du paiement. Le PDF est généré localement et ne vaut pas preuve de paiement. « Réinitialiser la démo » restaure le compte initial après confirmation.

Les versements sont rejoués dans leur ordre d’enregistrement par `dist/ledger.js`. Exécuter `node tests/ledger.test.cjs` pour vérifier les répartitions, les plafonds et le solde après plusieurs versements.

## Reçu de simulation

Le reçu A4 reprend le logo E²C et indique la date à Brazzaville, le numéro du branchement et le titulaire fictif. Il compare les dettes antérieures, la facture en cours et le total dû avant et après le versement. Ces montants correspondent à la date de l’opération, même si le reçu est téléchargé plus tard. Seuls l’étape 3, avant confirmation, et le reçu indiquent le montant des frais sous le libellé « Frais ». L’historique affiche les montants affectés aux factures. Le QR code ouvre uniquement https://e2c.cg/ et ne sert pas à authentifier un paiement. Les ressources graphiques sont intégrées à `dist/receipt-assets.js` pour fonctionner hors ligne. La référence du reçu est locale à la démonstration.

## Correspondance avec le duplicata BT

La recherche utilise le numéro de branchement. Le compte fictif emploie dix chiffres en groupes de 4, 2 et 4 chiffres. Conserver les zéros initiaux. Les formats et les modalités de récupération restent à confirmer par E²C.

Le modèle reprend les montants et la période du duplicata fourni, avec des identifiants fictifs. Il ne contient ni la photo ni les coordonnées de l’abonné. Les rubriques de consommation et de droit à la consommation totalisent 12 462 FCFA hors taxes. La RAV, la TVA, la C.A. et le timbre électronique portent le montant de la période à 15 867 FCFA.

Les périodes des anciennes factures sont illustratives. Le paiement partiel, l’affectation de chaque versement et le taux de 3,5 % sont des hypothèses à valider par E²C. Les frais sont arrondis au franc CFA le plus proche par versement, les demi-francs vers le haut. Les anciens versements conservent leurs frais d’origine. Le solde historique de l’exemple ne permet pas de connaître le solde réel.

La simulation à 70 000 FCFA de dettes utilise un historique distinct des essais précédents. Le navigateur conserve uniquement les opérations fictives dans le stockage local. Les montants restent disponibles sur le même navigateur entre visites, sauf si le stockage est bloqué ou effacé. Le portail ne demande aucun code secret. En production, le système de facturation devra fournir les soldes et conserver chaque versement confirmé. Il devra vérifier le plafond de chaque dette et enregistrer les affectations dans une transaction unique pour éviter les doubles règlements.

## Raccordement proposé à WordPress

Le chemin proposé est `https://e2c.cg/paiement/`. Il reste à réserver et à configurer par l’équipe qui administre le domaine.

- En préproduction privée, servir le contenu de `dist/` sous `/paiement/` et conserver les chemins relatifs. Vérifier les règles de réécriture WordPress et la disponibilité des fichiers sous `/paiement/assets/`.
- Dans une page de test, insérer le contenu de [bouton-wordpress.html](integration/bouton-wordpress.html) dans un [bloc HTML personnalisé](https://wordpress.org/documentation/article/custom-html/) ou un widget HTML Elementor. Si le portail dispose de son propre sous-domaine, remplacer le chemin du bouton par son URL HTTPS approuvée.
- Tester le lien depuis la page de test et le retour via « Site E²C ». Réserver le lien public à la version de production validée. Ne pas diriger les clients vers la démonstration.

## Travail à réaliser avant encaissement

Les étapes suivantes décrivent l’intégration à développer. Aucun réglage du navigateur ne peut activer des paiements réels.

1. Faire confirmer par E²C le format du numéro de branchement, les agences couvertes, les montants, les frais, les règles de règlement et les opérateurs agréés. Obtenir les contrats d’API et les accès de test par un canal sécurisé.
2. Remplacer les données fictives par un service serveur relié à la facturation d’E²C. Vérifier la possession du téléphone associé avant de communiquer un numéro de branchement. Contrôler l’accès à chaque facture et reçu, limiter les recherches répétées et présenter seulement les éléments nécessaires à la vérification par l’abonné.
3. Créer les transactions côté serveur avec le montant et la devise issus de la facture. Conserver les clés du prestataire côté serveur. Confier la validation du paiement à l’opérateur, sans recueillir de code secret sur le portail.
4. Vérifier auprès du prestataire le statut, la référence, le montant et la devise. Authentifier les notifications et traiter chaque opération une seule fois. Rapprocher le règlement et la facture dans le système E²C avant d’émettre un reçu définitif. Remplacer l’historique simulé par un accès contrôlé aux reçus.
5. Tester en environnement de recette les numéros de branchement inconnus, les factures déjà soldées, les doubles clics, les paiements en attente, refusés ou expirés, les notifications répétées et les interruptions de réseau. Prévoir la reprise des opérations et le rapprochement comptable.
6. Valider avec E²C les textes de confidentialité, le support, les droits sur les visuels et les mentions légales. Faire approuver les tests de bout en bout et la revue de sécurité avant d’ouvrir les accès de production et de publier le bouton.

Référence technique pour les contrôles de paiement — [OWASP, intégration d’un prestataire de paiement](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Payment_Gateway_Integration_Cheat_Sheet.html).

## Sources

- [E²C](https://e2c.cg/) fournit le logo, l’icône, les visuels des opérateurs et les contacts. Les marques restent la propriété de leurs titulaires.
- [Airtel Money Congo](https://www.airtelmoney.cg/am-paiement-de-facture) décrit le paiement par téléphone. [MTN Congo](https://www.mtn.cg/momo/particuliers/paiement-de-facture-delectricite/) présente le paiement de factures d’électricité. Ces pages ne constituent pas un accord d’intégration.
- Outfit est distribuée sous [licence SIL Open Font License](dist/assets/OFL-outfit.txt).
- Le portrait de campagne a été généré pour cette démonstration, sans représentation d’une employée identifiée.

- [Préfixes téléphoniques du Congo](https://www.itu.int/en/ITU-D/Regional-Presence/Africa/Documents/SMS4DC/Fiche%20sur%20les%20informations%20pratiques.pdf#page=4) répertoriés par l’UIT.
- Génération de reçus avec [pdf-lib](https://github.com/Hopding/pdf-lib) sous [licence MIT](dist/vendor/pdf-lib-LICENSE.md).
