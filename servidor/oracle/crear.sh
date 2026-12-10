#!/usr/bin/env bash
# SE EJECUTA EN: Oracle Cloud Shell. Crea UNA VM Always Free (A1 Flex ARM64, 2 OCPU, 12 GB, 50 GB) y su red mínima.
#   bash crear.sh --plan     muestra lo que haría, sin cambios
#   bash crear.sh --crear    lo crea tras escribir CREAR. Un solo intento por dominio de disponibilidad: sin bucles.
# No crea nada de pago. Si no hay capacidad, se detiene y deja funcional la variante sin servidor.
set -euo pipefail
T="${OCI_TENANCY:?ejecuta dentro de Cloud Shell}"; N=estudio-ia; OCPU=2; GB=12; DISCO=50; FORMA=VM.Standard.A1.Flex
MODO="${1:---plan}"
MIIP="$(curl -fsS -m 10 https://api.ipify.org)"
IMG="$(oci compute image list --compartment-id "$T" --operating-system "Canonical Ubuntu" --operating-system-version "24.04" --shape "$FORMA" --sort-by TIMECREATED --sort-order DESC --query 'data[0].id' --raw-output)"
echo "Plan: $FORMA ${OCPU} OCPU / ${GB} GB / arranque ${DISCO} GB, Ubuntu 24.04 ARM64"
echo "Red: VCN 10.77.0.0/16; entrada pública solo 80 y 443; SSH (22) SOLO desde esta Cloud Shell ($MIIP/32)"
echo "Imagen: ${IMG:0:40}…"
PRINCIPAL="$(oci iam region-subscription list --tenancy-id "$T" --query 'data[?"is-home-region"]."region-name" | [0]' --raw-output)"
[ "${OCI_REGION:-}" = "$PRINCIPAL" ] || { echo "Cloud Shell está en ${OCI_REGION:-?} y la región principal es $PRINCIPAL. Fuera de ella Always Free no aplica: cambia de región arriba a la derecha."; exit 1; }
YA="$(oci compute instance list --compartment-id "$T" --display-name $N --query 'length(data[?"lifecycle-state"!=`TERMINATED`])' --raw-output 2>/dev/null || echo 0)"
RED="$(oci network vcn list --compartment-id "$T" --display-name $N --query 'length(data)' --raw-output 2>/dev/null || echo 0)"
[ "${YA:-0}" = 0 ] && [ "${RED:-0}" = 0 ] || { echo "Ya existe una instancia o una red llamada $N (instancias: $YA, redes: $RED). No se crea nada más: revísalas o bórralas en la consola antes de reintentar."; exit 1; }
[ "$MODO" = "--crear" ] || { echo "Nada creado. Revisa antes: bash comprobar.sh. Para crear: bash crear.sh --crear"; exit 0; }
read -r -p "Confirmo que comprobar.sh mostró cuota libre suficiente y cuenta sin cargos. Escribe CREAR: " R; [ "$R" = CREAR ] || exit 1
[ -f ~/.ssh/estudio_ia ] || ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/estudio_ia           # la clave privada no sale de Cloud Shell
q() { oci "$@" --raw-output; }
VCN="$(q network vcn create --compartment-id "$T" --cidr-block 10.77.0.0/16 --display-name $N --dns-label estudioia --query data.id --wait-for-state AVAILABLE 2>/dev/null)"
IGW="$(q network internet-gateway create --compartment-id "$T" --vcn-id "$VCN" --is-enabled true --display-name $N --query data.id --wait-for-state AVAILABLE 2>/dev/null)"
RT="$(q network vcn get --vcn-id "$VCN" --query 'data."default-route-table-id"')"
oci network route-table update --rt-id "$RT" --force --route-rules "[{\"destination\":\"0.0.0.0/0\",\"networkEntityId\":\"$IGW\"}]" >/dev/null
SL="$(q network vcn get --vcn-id "$VCN" --query 'data."default-security-list-id"')"
oci network security-list update --security-list-id "$SL" --force --ingress-security-rules "[
 {\"protocol\":\"6\",\"source\":\"0.0.0.0/0\",\"tcpOptions\":{\"destinationPortRange\":{\"min\":80,\"max\":80}}},
 {\"protocol\":\"6\",\"source\":\"0.0.0.0/0\",\"tcpOptions\":{\"destinationPortRange\":{\"min\":443,\"max\":443}}},
 {\"protocol\":\"6\",\"source\":\"$MIIP/32\",\"tcpOptions\":{\"destinationPortRange\":{\"min\":22,\"max\":22}}}]" >/dev/null
SUB="$(q network subnet create --compartment-id "$T" --vcn-id "$VCN" --cidr-block 10.77.1.0/24 --display-name $N --dns-label red --query data.id --wait-for-state AVAILABLE 2>/dev/null)"
ID=""
for AD in $(oci iam availability-domain list --compartment-id "$T" --query 'data[].name' --raw-output | tr -d '[]", '); do
  echo "Intento único en $AD…"
  ID="$(q compute instance launch --compartment-id "$T" --availability-domain "$AD" --shape $FORMA --shape-config "{\"ocpus\":$OCPU,\"memoryInGBs\":$GB}" \
        --image-id "$IMG" --boot-volume-size-in-gbs $DISCO --subnet-id "$SUB" --assign-public-ip true --display-name $N \
        --ssh-authorized-keys-file ~/.ssh/estudio_ia.pub --query data.id --wait-for-state RUNNING 2>/tmp/eia.err)" && break
  grep -qi "capacity" /tmp/eia.err && echo "  sin capacidad en $AD" || { cat /tmp/eia.err; break; }
done
[ -n "$ID" ] || { echo "No hay capacidad gratuita ahora. No se reintenta en bucle. La red $N quedó creada (no tiene costo): bórrala en Networking → Virtual cloud networks antes de un nuevo intento. El plugin funciona sin servidor."; exit 1; }
IP="$(q compute instance list-vnics --instance-id "$ID" --query 'data[0]."public-ip"')"
echo "VM creada. IP pública: $IP"
echo "Huella de la VM (compárala con la que muestre ssh la primera vez):"
H="$(q compute console-history capture --instance-id "$ID" --query data.id --wait-for-state SUCCEEDED 2>/dev/null)" && oci compute console-history get-content --instance-console-history-id "$H" --file - 2>/dev/null | grep -A1 "ED25519" | head -4 || echo "(aún no disponible; espera 2 minutos y mira Compute → Instances → estudio-ia → Console history)"
echo "Conectar desde Cloud Shell:  ssh -i ~/.ssh/estudio_ia ubuntu@$IP"
echo "Al terminar la instalación, cierra el 22: quita la tercera regla en Networking → VCN $N → Security Lists."
