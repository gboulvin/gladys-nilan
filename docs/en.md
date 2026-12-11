# Nilan

Control your Nilan ventilation and heat pump from Gladys, locally over Modbus TCP.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Nilan**, click **Install** and wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in:

- **IP address**: the address of the Nilan Modbus gateway (or of the controller's network port);
- **Modbus port** (502) and **unit id** (1) unless your setup differs;
- **Refresh interval**: how often the unit is read (60 s minimum).

Use **Test the connection** to check the address. Access is local only: no cloud account is needed.

## Devices

Run a scan: the **Nilan** device offers on/off, ventilation speed (1 to 4), target temperature, and the outdoor, supply air, extract air and room temperatures. The register map follows the Nilan CTS602 controller; other generations may use other addresses.

## Scenes and dashboards

- **Triggers**: _Ventilation speed changed_ (with the new and previous speed) and _Unit unreachable_.
- **Actions**: _Set the ventilation speed_ (1 to 4) and _Turn the unit on or off_.
- **Widget** _Nilan status_: outdoor and supply temperatures, ventilation speed, connection state and four speed shortcuts.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-nilan/issues).
