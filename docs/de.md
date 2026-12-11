# Nilan

Steuern Sie Ihre Nilan-Lüftung und Wärmepumpe aus Gladys, lokal über Modbus TCP.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen. Suchen Sie **Nilan**, klicken Sie auf **Installieren** und warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **IP-Adresse**: Adresse des Nilan-Modbus-Gateways (oder des Netzwerkanschlusses des Reglers);
- **Modbus-Port** (502) und **Geräte-ID** (1), sofern Ihre Installation nicht abweicht;
- **Aktualisierungsintervall**: wie oft das Gerät gelesen wird (mindestens 60 s).

Mit **Verbindung testen** prüfen Sie die Adresse. Der Zugriff ist rein lokal: Es ist kein Cloud-Konto nötig.

## Geräte

Starten Sie einen Scan: Das Gerät **Nilan** bietet Ein/Aus, Lüftungsstufe (1 bis 4), Zieltemperatur sowie Außen-, Zuluft-, Abluft- und Raumtemperatur. Die Registerbelegung folgt dem Nilan-Regler CTS602; andere Generationen können andere Adressen nutzen.

## Szenen und Dashboards

- **Auslöser**: _Lüftungsstufe geändert_ (neue und vorherige Stufe) und _Gerät nicht erreichbar_.
- **Aktionen**: _Lüftungsstufe einstellen_ (1 bis 4) und _Gerät ein- oder ausschalten_.
- **Widget** _Nilan-Status_: Außen- und Zulufttemperatur, Lüftungsstufe, Verbindungsstatus und vier Stufen-Schnellwahltasten.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-nilan/issues).
