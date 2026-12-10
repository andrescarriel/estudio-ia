#!/usr/bin/env bash
# SE EJECUTA EN: Oracle Cloud Shell (icono >_ de la consola web). SOLO LECTURA: no crea ni cambia nada.
# Muestra únicamente datos no sensibles para decidir si la VM cabe en Always Free.
set -uo pipefail
T="${OCI_TENANCY:?abre este script dentro de Cloud Shell}"
echo "== Región =="
oci iam region-subscription list --tenancy-id "$T" --query 'data[].{region:"region-name",principal:"is-home-region",estado:status}' --output table
echo "Región actual de Cloud Shell: ${OCI_REGION:-desconocida}  (los recursos Always Free solo son gratis en la región principal)"
echo; echo "== Instancias existentes (todas cuentan contra la cuota) =="
oci compute instance list --compartment-id "$T" --all --query 'data[?"lifecycle-state"!=`TERMINATED`].{nombre:"display-name",forma:shape,ocpu:"shape-config".ocpus,gb:"shape-config"."memory-in-gbs",estado:"lifecycle-state"}' --output table
echo; echo "== Almacenamiento de bloques (arranque + datos; tope gratuito combinado: 200 GB) =="
SUMA=0
for AD in $(oci iam availability-domain list --compartment-id "$T" --query 'data[].name' --raw-output | tr -d '[]", '); do
  for G in $(oci bv boot-volume list --compartment-id "$T" --availability-domain "$AD" --all --query 'data[?"lifecycle-state"!=`TERMINATED`]."size-in-gbs"' --raw-output 2>/dev/null | tr -d '[], '); do SUMA=$((SUMA+G)); done
  echo "-- $AD: núcleos A1 disponibles según límites:"
  oci limits resource-availability get --compartment-id "$T" --service-name compute --limit-name standard-a1-core-count --availability-domain "$AD" --query 'data.{disponible:available,usado:used}' --output table 2>/dev/null || echo "   (límite no consultable)"
done
for G in $(oci bv volume list --compartment-id "$T" --all --query 'data[?"lifecycle-state"!=`TERMINATED`]."size-in-gbs"' --raw-output 2>/dev/null | tr -d '[], '); do SUMA=$((SUMA+G)); done
echo "GB de bloques en uso: $SUMA   → libres dentro del tope gratuito: $((200-SUMA)) GB"
echo; echo "== Copias de volumen (tope gratuito: 5) =="; oci bv backup list --compartment-id "$T" --all --query 'length(data)' 2>/dev/null
echo; echo "== Object Storage (tope gratuito: 20 GB) =="; oci os bucket list --compartment-id "$T" --query 'data[].name' --output table 2>/dev/null
echo; echo "AVISO: solo se revisa el compartimento raíz. Si tienes otros compartimentos, sus recursos también cuentan: revísalos en la consola."
echo; echo "== Tipo de cuenta =="
echo "Compruébalo a mano: menú ☰ → Billing & Cost Management → Upgrade and Manage Payment. Debe decir 'Always Free' o 'Free Trial'."
echo "Un saldo promocional (Free Trial) NO es cuota permanente: caduca. Si dice 'Pay As You Go', un exceso SÍ se cobra."
echo; echo "Comparte con Claude solo: región principal, tabla de instancias (forma/ocpu/gb), GB en uso, núcleos A1 disponibles y tipo de cuenta."
