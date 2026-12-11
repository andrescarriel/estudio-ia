# Servidor propio opcional de estudio-ia

Repositorio privado de documentos, reportes, videos, audios y subtítulos con versiones, búsqueda de texto completo y un Nemotron pequeño en CPU. **El plugin no depende de él**: sin servidor, la memoria vive en el repositorio de cada proyecto.

Estado: el código está **probado en simulación** (loopback, datos ficticios, `python3 -m unittest discover -s servidor/pruebas`). **Nada de esto se ha comprobado en una VM real**: los scripts de `oracle/` y `despliegue/` están *listos sin probar*.

## Qué cabe gratis (Oracle Always Free, verificado en la documentación el 2026-12-10 y de nuevo el 2026-12-11)

| Recurso | Cuota permanente | Uso previsto |
|---|---|---|
| Ampere A1 | 1.500 OCPU-h y 9.000 GB-h al mes = 2 OCPU y 12 GB | 1 VM `VM.Standard.A1.Flex` 2 OCPU / 12 GB |
| Bloques | 200 GB sumando arranque y datos; 5 copias | 50 GB de arranque (datos opcionales hasta 150 GB) |
| Object Storage | 20 GB | copias cifradas fuera de la VM |
| Salida de red | 10 TB/mes | muy por debajo |

Riesgos: Oracle puede reclamar instancias Always Free inactivas (7 días con CPU, red y memoria por debajo del 20 %). Un saldo promocional no es cuota permanente. Si la cuenta es *Pay As You Go*, un exceso se cobra: no la conviertas.

Alternativa de pago (solo comparación, **no autorizada**): OVHcloud VPS-2, 4 vCore / 8 GB / 75 GB, desde 7,21 €/mes sin IVA (8,72 € con IVA; unos 105 € al año con IVA). El compromiso mínimo y el precio sin compromiso no se pudieron confirmar. VPS-1 (4 GB, 3,81 €/mes) serviría solo como repositorio y API, sin modelo.

## Antes de crear nada: solo el diagnóstico

`servidor/oracle/comprobar.sh` se revisó línea a línea el 2026-12-11: solo ejecuta consultas `list` y `get` de la CLI de Oracle. No crea, cambia ni descarga nada, y no muestra secretos. Distingue lo que puede y no puede decirte:

| Qué | Lo muestra | Límite |
|---|---|---|
| Cuota y recursos ya usados (instancias, GB de bloques, copias, buckets) | sí | solo el compartimento raíz |
| Núcleos A1 «disponibles» según tus límites | sí | es el límite de tu cuenta, **no** la capacidad real del centro de datos |
| Capacidad real para lanzar la VM | **no**: desconocida hasta intentar crearla | Oracle puede responder «Out of host capacity» |
| Estimación de facturación | **no** | se mira a mano en *Billing & Cost Management* |

Para ejecutar únicamente el diagnóstico:

1. En GitHub abre la rama `claude/wizardly-mendel-1suo0o` → `servidor/oracle/comprobar.sh` → *Download raw file*.
2. En la consola de Oracle abre Cloud Shell (icono `>_`) y usa ⚙ → *Upload* para subir el archivo.
3. **Cloud Shell** — comprueba que es el mismo archivo (el valor esperado está en `docs/estado-integracion.md`):
   ```bash
   sha256sum comprobar.sh
   ```
4. **Cloud Shell** — ejecuta solo el diagnóstico:
   ```bash
   bash comprobar.sh
   ```

Cloud Shell solo administra la infraestructura; no es donde corre nada del plugin. Comparte únicamente lo que el propio script indica al final.

## Una VM o dos

La cuota gratuita actual equivale a 2 OCPU y 12 GB en total (verificado el 2026-12-11; ya no son 4 OCPU / 24 GB).

| Opción | Disco de arranque | Para el modelo | Recomendación |
|---|---|---|---|
| **1 VM de 2 OCPU / 12 GB** | 50 GB (quedan 150 GB) | Nano 4B (2,9 GB) cabe con holgura junto al repositorio | **por defecto**: una VM, dos funciones (repositorio + modelo), una inferencia pesada a la vez |
| 2 VM de 1 OCPU / 6 GB | 2 × 50 GB (quedan 100 GB) | Nano cabría en 6 GB, pero con 1 OCPU sería aún más lento | solo si quisieras aislar el modelo; duplica mantenimiento y no suma memoria ni calidad |

Dos servidores no suman su memoria ni su ventana de contexto. Nada de esto se ha creado.

## Modelos locales previstos

- `nemotron-3-nano:4b` (2,9 GB, Q4_K_M, NVIDIA Open Model License): clasificación y extracción corta. Datos de su ficha en Ollama; el soporte ARM64 **no** consta en la ficha y se comprobará al instalar (`instalar_ollama.sh --comprobar`).
- `qwen3-embedding:0.6b` (639 MB, Q8_0): buscador semántico **solo si mejora** la recuperación frente al índice de texto completo actual. Su licencia no consta en la ficha: no se instala hasta verificarla. Los vectores sirven para encontrar documentos, no para decidir si se contradicen.
- Super, Ultra y Wan no se ejecutan en esta CPU.
- Prueba de que la inferencia es local: `sudo bash servidor/despliegue/probar_aislado.sh` bloquea la red externa del proceso del modelo, pide una respuesta y reporta duración, memoria, CPU y disco. Preparado sin probar.

Si Oracle no tiene cupo, el plugin sigue en modo sin servidor. Para un segundo entorno en otro proveedor (solo estimación, **nada aprovisionado**): Cloud Run tiene un nivel gratuito mensual pero funciona sobre una cuenta de facturación y cobra todo exceso; Modal da US$30 de cómputo al mes pero exige método de pago y cobra automáticamente al superarlos. Ninguno cuenta como gratuito seguro.

## Trabajos directos (sin Claude)

El servidor acepta trabajos cerrados por `/v1/trabajos` (crear, consultar, cancelar). `servidor/directo.py` los envía desde cualquier máquina con Python 3 sin usar Claude:

```bash
python3 directo.py --url https://TU-SERVIDOR --token-archivo ~/.estudio-token enviar --tarea resumir --clasificacion sintetico --archivo nota.txt --cliente-id informe-2026-12
```

```bash
python3 directo.py --url https://TU-SERVIDOR --token-archivo ~/.estudio-token esperar ID_DEL_TRABAJO
```

Reenviar con el mismo `--cliente-id` devuelve el mismo trabajo. El resultado llega con `revision: pendiente`: nunca se declara revisado solo. Probado en simulación (`servidor/pruebas/test_directo.py`) con la salida externa bloqueada.

## Pasos (todo desde el navegador)

Cada bloque indica dónde se ejecuta. **Cloud Shell** es la terminal temporal de la consola de Oracle; **VM** es el servidor.

1. **Cloud Shell** — sube el paquete: descarga `dist/estudio-ia-servidor.tar.gz` y su `.sha256` desde GitHub (rama de instalación → archivo → *Download raw file*), y en Cloud Shell usa el menú ⚙ → *Upload*. Comprueba y descomprime:
   ```bash
   sha256sum -c estudio-ia-servidor.tar.gz.sha256 && tar xzf estudio-ia-servidor.tar.gz
   ```
2. **Cloud Shell** — comprobación sin cambios: `bash servidor/oracle/comprobar.sh`. Si la previsión no es cero o hay dudas, detente.
3. **Cloud Shell** — `bash servidor/oracle/crear.sh --plan` y luego `--crear` (o crea la VM a mano en *Compute → Instances* con esos mismos valores).
4. **Cloud Shell → VM** — copia e instala (verifica la huella que muestra `ssh` contra la impresa por `crear.sh`):
   ```bash
   scp -i ~/.ssh/estudio_ia estudio-ia-servidor.tar.gz ubuntu@IP: && ssh -i ~/.ssh/estudio_ia ubuntu@IP
   ```
   **VM**:
   ```bash
   tar xzf estudio-ia-servidor.tar.gz && sudo bash servidor/despliegue/instalar.sh --comprobar
   ```
   ```bash
   sudo bash servidor/despliegue/instalar.sh --instalar
   ```
   Sin dominio propio usa `IP-con-guiones.sslip.io` con certificado de Let's Encrypt (gratis). Con dominio: `--dominio memoria.tudominio.com` tras apuntar un registro A a la IP.
5. **VM** — crea el proyecto y las credenciales (una de agente y otra de usuario; el valor se muestra una sola vez):
   ```bash
   sudo -u estudio python3 /opt/estudio-ia/gestion.py proyecto mi-proyecto
   ```
   ```bash
   sudo -u estudio python3 /opt/estudio-ia/gestion.py token mi-proyecto --rol agente
   ```
   ```bash
   sudo -u estudio python3 /opt/estudio-ia/gestion.py token mi-proyecto --rol usuario
   ```
6. **Claude Code web** — entorno del proyecto → *Edit* → *Network secrets* → *Add secret*: Allowed websites = el host exacto, Header `Authorization`, Prefix `Bearer`, Value = el token de agente copiado de la consola. Nunca lo pegues en el chat. Un entorno por proyecto: el proxy no debe inyectar dos secretos en el mismo host.
7. **Repositorio del proyecto** — en `.estudio-ia/proyecto.json`: `"servidor": {"host": "<host>", "clasificacion_maxima": "sintetico"}` y `"destinos": {"servidor": "vivo"}`. Sube la clasificación máxima solo cuando decidas que ese alojamiento está autorizado para esos datos.
8. **Navegador** — descargas privadas en `https://<host>/descargas` con el token de **usuario** (distinto del de los agentes).
9. **VM** (opcional) — modelo pequeño: `sudo bash servidor/despliegue/instalar_ollama.sh --comprobar`, luego `--instalar`, y `python3 /opt/estudio-ia/evaluar_nano.py`. Copias: `sudo bash servidor/despliegue/respaldo.sh --preparar` y `--ahora`.
10. **Cloud Shell** — cierra el puerto 22 (lo indica `crear.sh`).

## Garantías del diseño

- Solo escucha en `127.0.0.1`; lo único público es Caddy en 443 (y 80 para emitir el certificado). Ollama en `127.0.0.1:11434`.
- El proyecto se deriva de la credencial; un campo `proyecto` en el cuerpo se ignora. Credenciales revocables (`gestion.py revocar <id>`), guardadas solo como hash.
- Sin terminal remota, sin SQL libre, sin borrado. Los agentes no aprueban; aprobar exige credencial de usuario.
- Archivos validados por tipo real, sin macros ni ejecutables; guardados por hash, nunca por el nombre recibido.
- Cifrado en reposo: los volúmenes de Oracle van cifrados por el proveedor; las copias salen cifradas con AES-256 y la frase se guarda aparte.

## Actualizar y revertir

- Actualizar: sube el paquete nuevo, verifica el SHA-256 y repite `instalar.sh --instalar` (idempotente; no toca los datos).
- Revertir: instala el paquete anterior de la misma forma. Los datos no cambian de formato entre versiones 0.1.x.
- Retirar: `sudo systemctl disable --now estudio-ia caddy`; los datos quedan en `/var/lib/estudio-ia` hasta que tú los borres.
