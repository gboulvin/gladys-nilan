# Nilan

Controle su ventilación y bomba de calor Nilan desde Gladys, en local por Modbus TCP.

## Instalación

En Gladys, abra **Integraciones** y la tienda de integraciones externas. Busque **Nilan**, haga clic en **Instalar** y espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Dirección IP**: la de la pasarela Modbus de Nilan (o del puerto de red del regulador);
- **Puerto Modbus** (502) e **ID de unidad** (1) salvo que su instalación difiera;
- **Intervalo de actualización**: frecuencia de lectura de la unidad (mínimo 60 s).

**Probar la conexión** comprueba la dirección. El acceso es solo local: no hace falta ninguna cuenta en la nube.

## Dispositivos

Inicie una búsqueda: el dispositivo **Nilan** ofrece encendido/apagado, velocidad de ventilación (1 a 4), temperatura objetivo y las temperaturas exterior, de impulsión, de extracción y de la habitación. El mapa de registros sigue el regulador Nilan CTS602; otras generaciones pueden usar otras direcciones.

## Escenas y paneles

- **Disparadores**: _Velocidad de ventilación modificada_ (nueva y anterior) y _Unidad inaccesible_.
- **Acciones**: _Ajustar la velocidad de ventilación_ (1 a 4) y _Encender o apagar la unidad_.
- **Widget** _Estado de la Nilan_: temperaturas exterior e impulsión, velocidad, estado de la conexión y cuatro atajos de velocidad.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-nilan/issues).
