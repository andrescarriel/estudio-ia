#!/usr/bin/env python3
"""Administración LOCAL (consola de la VM). No se expone por red. Emite/revoca credenciales, aprueba, respalda y restaura."""
from __future__ import annotations
import argparse, hashlib, json, os, shutil, subprocess, sys, tarfile, tempfile, time
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nucleo  # noqa: E402


def respaldar(datos: str, destino: str, clave: str) -> dict:
    """tar + cifrado simétrico AES-256 (gpg). La clave vive en un archivo aparte que NO va en la copia."""
    if not shutil.which("gpg"):
        raise SystemExit("falta gpg")
    Path(destino).mkdir(parents=True, exist_ok=True)
    out = Path(destino) / f"estudio-ia-{time.strftime('%Y%m%d-%H%M%S')}.tar.gz.gpg"
    for db in Path(datos).rglob("catalogo.sqlite"):                 # consolida WAL antes de copiar
        import sqlite3
        c = sqlite3.connect(db); c.execute("PRAGMA wal_checkpoint(TRUNCATE)"); c.close()
    with tempfile.NamedTemporaryFile(suffix=".tar.gz", dir=destino) as tmp:
        with tarfile.open(tmp.name, "w:gz") as t:
            t.add(datos, arcname="datos", filter=lambda i: None if i.name.endswith((".tmp", "-wal", "-shm")) or "/cargas/" in i.name else i)
        subprocess.run(["gpg", "--batch", "--yes", "--pinentry-mode", "loopback", "--passphrase-file", clave, "--symmetric",
                        "--cipher-algo", "AES256", "-o", str(out), tmp.name], check=True)
    os.chmod(out, 0o600)
    return {"copia": str(out), "bytes": out.stat().st_size, "sha256": hashlib.sha256(out.read_bytes()).hexdigest()}


def restaurar(copia: str, destino: str, clave: str) -> dict:
    d = Path(destino)
    if d.exists() and any(d.iterdir()):
        raise SystemExit("el directorio de restauración debe estar vacío (nunca se sobrescriben datos)")
    d.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".tar.gz") as tmp:
        subprocess.run(["gpg", "--batch", "--yes", "--pinentry-mode", "loopback", "--passphrase-file", clave, "--decrypt", "-o", tmp.name, copia], check=True)
        with tarfile.open(tmp.name) as t:
            t.extractall(d, filter="data")
    return verificar(str(d / "datos"))


def verificar(datos: str) -> dict:
    """Comprueba que cada objeto coincide con su hash."""
    total = malos = 0
    for f in Path(datos).glob("proyectos/*/objetos/*"):
        total += 1
        if hashlib.sha256(f.read_bytes()).hexdigest() != f.name:
            malos += 1
    return {"datos": datos, "objetos": total, "corruptos": malos, "integro": malos == 0}


def main() -> None:
    ap = argparse.ArgumentParser(description="Gestión local de estudio-ia (ejecutar en la VM como el usuario de servicio)")
    ap.add_argument("--datos", default=os.environ.get("ESTUDIO_DATOS", "/var/lib/estudio-ia"))
    s = ap.add_subparsers(dest="c", required=True)
    x = s.add_parser("proyecto"); x.add_argument("id")
    x = s.add_parser("token"); x.add_argument("proyecto"); x.add_argument("--rol", choices=["agente", "usuario"], required=True)
    x.add_argument("--permisos", default=""); x.add_argument("--etiqueta", default="")
    s.add_parser("tokens")
    x = s.add_parser("revocar"); x.add_argument("id")
    x = s.add_parser("respaldar"); x.add_argument("--destino", required=True); x.add_argument("--clave", required=True)
    x = s.add_parser("restaurar"); x.add_argument("--copia", required=True); x.add_argument("--destino", required=True); x.add_argument("--clave", required=True)
    s.add_parser("verificar")
    a = ap.parse_args()
    if a.c == "restaurar":
        return print(json.dumps(restaurar(a.copia, a.destino, a.clave), indent=1))
    if a.c == "verificar":
        return print(json.dumps(verificar(a.datos), indent=1))
    if a.c == "respaldar":
        return print(json.dumps(respaldar(a.datos, a.destino, a.clave), indent=1))
    alm = nucleo.Almacen(a.datos)
    if a.c == "proyecto":
        print(json.dumps({"proyecto": alm.crear_proyecto(a.id)}))
    elif a.c == "token":
        perm = [p for p in a.permisos.split(",") if p] or (["leer", "escribir", "analizar"] if a.rol == "agente" else ["leer", "descargar", "aprobar"])
        tid, tok = alm.emitir_token(a.proyecto, a.rol, perm, a.etiqueta)
        print(f"id: {tid}\nproyecto: {a.proyecto}\nrol: {a.rol}\npermisos: {','.join(perm)}", file=sys.stderr)
        print("Copia el valor siguiente directamente al destino (Network secrets o tu gestor de claves). No se volverá a mostrar:", file=sys.stderr)
        print(tok)
    elif a.c == "tokens":
        print(json.dumps(alm.tokens(), indent=1))
    elif a.c == "revocar":
        print(json.dumps({"revocado": alm.revocar_token(a.id)}))


if __name__ == "__main__":
    main()
