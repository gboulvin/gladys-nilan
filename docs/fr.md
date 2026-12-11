# Nilan

Pilotez votre ventilation et PAC Nilan depuis Gladys, en local via Modbus TCP.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes. Cherchez **Nilan**, cliquez sur **Installer** et attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse IP** : celle de la passerelle Modbus Nilan (ou du port réseau du régulateur) ;
- **Port Modbus** (502) et **identifiant d'unité** (1) sauf installation différente ;
- **Intervalle de rafraîchissement** : fréquence de lecture de l'unité (60 s minimum).

Le bouton **Tester la connexion** vérifie l'adresse. L'accès est uniquement local : aucun compte cloud n'est nécessaire.

## Appareils

Lancez une recherche : l'appareil **Nilan** propose marche/arrêt, vitesse de ventilation (1 à 4), température cible, et les températures extérieure, d'air soufflé, d'air extrait et de la pièce. La table des registres suit le régulateur Nilan CTS602 ; d'autres générations peuvent utiliser d'autres adresses.

## Scènes et tableaux de bord

- **Déclencheurs** : _Vitesse de ventilation modifiée_ (nouvelle et précédente vitesse) et _Unité injoignable_.
- **Actions** : _Régler la vitesse de ventilation_ (1 à 4) et _Allumer ou éteindre l'unité_.
- **Widget** _État de la Nilan_ : températures extérieure et soufflée, vitesse, état de la connexion et quatre raccourcis de vitesse.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-nilan/issues).
