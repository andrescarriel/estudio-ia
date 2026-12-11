"""Control de gasto en código. El modelo puede recomendar una ruta; nunca autorizar un gasto.

Modos por proyecto:
  solo_gratis    (predeterminado) solo rutas de costo 'cuota_incluida'.
  cotizar        devuelve una propuesta SIN enviar datos al servicio de pago.
  pago_limitado  INACTIVO: el presupuesto real está fijado en US$0 en código (politica.PRESUPUESTO_USD).

El libro de reservas existe para demostrar el control: con presupuesto real cero no admite ninguna reserva real.
"""
from __future__ import annotations
import math, sqlite3, time, uuid
from datetime import datetime, timezone
from . import politica, registro

MODOS = ("solo_gratis", "cotizar", "pago_limitado")
MINIMO_USD = 0.000001
CAMPOS_APROBACION = ("titular", "proveedor", "modelo", "proyecto", "finalidad", "max_por_trabajo_usd",
                     "max_por_mes_usd", "expira")

# Referencias para cotizar. NO verificadas en esta sesión: son puntos de partida, no precios vigentes.
REFERENCIAS = {
    "video_wan_por_clip": {"servicio": "Wan 2.2 por clip en un proveedor de pago", "unidad": "clip",
                           "precio_usd": None, "estado": "sin verificar"},
    "texto_modelo_grande": {"servicio": "modelo de texto grande de pago", "unidad": "millón de tokens",
                            "precio_usd": None, "estado": "sin verificar"},
}


def modo(pol: dict) -> str:
    m = (pol.get("gasto") or {}).get("modo", "solo_gratis")
    return m if m in MODOS else "solo_gratis"


def exigir_ruta_gratuita(costo: str, pol: dict) -> None:
    if costo != "cuota_incluida":
        m = modo(pol)
        raise politica.Denegado(
            "ruta de pago bloqueada: " + ("usa 'cotizar' para obtener una propuesta sin enviar datos"
                                          if m != "pago_limitado" else
                                          "el modo pago_limitado está inactivo (presupuesto real fijado en US$0 en código)"))


def aprobacion_valida(ap: dict | None, *, proyecto: str, ahora: float | None = None) -> tuple[bool, str]:
    """Comprueba la forma de una aprobación de gasto. Aun siendo válida NO activa pagos: el tope real es US$0."""
    if not isinstance(ap, dict) or any(ap.get(k) in (None, "") for k in CAMPOS_APROBACION):
        return False, "faltan campos: " + ", ".join(CAMPOS_APROBACION)
    if ap["proyecto"] != proyecto:
        return False, "la aprobación es de otro proyecto"
    try:
        exp = datetime.fromisoformat(str(ap["expira"]).replace("Z", "+00:00"))
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        mt, mm = float(ap["max_por_trabajo_usd"]), float(ap["max_por_mes_usd"])
    except Exception:
        return False, "fecha o importes ilegibles"
    if exp.timestamp() <= (ahora or time.time()):
        return False, "la aprobación venció"
    if not (0 < mt <= mm):
        return False, "importes incoherentes"
    return True, "forma válida; no modifica permisos de datos ni habilita contratar planes"


def cotizar(concepto: str, unidades: float, pol: dict) -> dict:
    """Propuesta sin envío de datos. Si el precio no está verificado, no se inventa un total."""
    ref = REFERENCIAS.get(concepto)
    if not ref:
        raise politica.Denegado("concepto sin referencia de precio; no se cotiza a ciegas")
    total = None if ref["precio_usd"] is None else round(ref["precio_usd"] * unidades, 4)
    return {"cotizacion": True, "datos_enviados": False, "concepto": ref["servicio"], "unidades": unidades,
            "unidad": ref["unidad"], "precio_unitario_usd": ref["precio_usd"], "costo_maximo_usd": total,
            "estado_del_precio": ref["estado"], "modo_gasto": modo(pol),
            "aviso": "Propuesta, no una decisión. Ninguna ruta de pago está activa: presupuesto autorizado US$0."
                     + ("" if total is not None else " El precio debe verificarse en la fuente oficial antes de decidir.")}


# ---------------- libro de reservas ----------------
def _con(raiz=None) -> sqlite3.Connection:
    d = politica.dir_estado(raiz) / "gasto"
    d.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(d / "libro.sqlite", timeout=30, isolation_level=None)
    con.execute("CREATE TABLE IF NOT EXISTS reservas(id TEXT PRIMARY KEY, libro TEXT, trabajo TEXT, proyecto TEXT, "
                "maximo REAL, real REAL, estado TEXT, creado TEXT, cerrado TEXT)")
    return con


def reservar(*, trabajo: str, maximo_usd: float, proyecto: str, libro: str = "real", limite_simulado_usd: float = 0.0,
             raiz=None) -> dict:
    """Reserva atómica del máximo posible ANTES de una operación facturable. Si no cabe, bloquea.

    libro='real': el límite es politica.PRESUPUESTO_USD (US$0): ninguna reserva positiva cabe.
    libro='simulado': solo para pruebas; nunca autoriza una llamada real.
    """
    if isinstance(maximo_usd, bool) or not isinstance(maximo_usd, (int, float)) or not math.isfinite(maximo_usd) \
            or maximo_usd < MINIMO_USD:
        raise politica.Denegado("el costo máximo debe poder acotarse con un número positivo y finito; si no, se bloquea")
    if libro not in ("real", "simulado"):
        raise politica.Denegado("libro desconocido")
    limite = politica.PRESUPUESTO_USD if libro == "real" else limite_simulado_usd
    if isinstance(limite, bool) or not isinstance(limite, (int, float)) or not math.isfinite(limite) or limite <= 0:
        raise politica.Denegado(f"el libro {libro} no tiene presupuesto: no admite ninguna reserva"
                                + (" (presupuesto real fijado en US$0)" if libro == "real" else ""))
    con = _con(raiz)
    try:
        con.execute("BEGIN IMMEDIATE")                       # un solo escritor: dos pedidos simultáneos no se pisan
        usado = con.execute("SELECT COALESCE(SUM(CASE WHEN estado='conciliada' THEN real ELSE maximo END),0) FROM reservas "
                            "WHERE libro=? AND proyecto=? AND estado IN ('activa','incierta','conciliada')",
                            (libro, proyecto)).fetchone()[0]
        if round((usado + maximo_usd) * 1e6) > round(limite * 1e6):     # comparación en millonésimas, sin tolerancia
            con.execute("ROLLBACK")
            raise politica.Denegado(f"reserva de US${maximo_usd:.2f} rechazada: supera el límite del libro {libro} "
                                    f"(US${limite:.2f}, comprometido US${usado:.2f})")
        rid = uuid.uuid4().hex
        con.execute("INSERT INTO reservas VALUES(?,?,?,?,?,?,?,?,?)",
                    (rid, libro, trabajo, proyecto, float(maximo_usd), None, "activa", registro.ahora(), None))
        con.execute("COMMIT")
        return {"reserva": rid, "libro": libro, "maximo_usd": maximo_usd, "autoriza_llamada_real": libro == "real"}
    finally:
        con.close()


def conciliar(reserva: str, real_usd: float | None, raiz=None, proyecto: str | None = None) -> dict:
    """Con costo real verificable se libera la diferencia. Con incertidumbre, la reserva se conserva entera."""
    con = _con(raiz)
    try:
        con.execute("BEGIN IMMEDIATE")
        if real_usd is not None and (isinstance(real_usd, bool) or not isinstance(real_usd, (int, float))
                                     or not math.isfinite(real_usd) or real_usd < 0):
            con.execute("ROLLBACK")
            raise politica.Denegado("costo real ilegible: la reserva se conserva hasta tener un importe verificable")
        r = con.execute("SELECT maximo, estado, proyecto FROM reservas WHERE id=?", (reserva,)).fetchone()
        if not r or r[1] not in ("activa", "incierta") or r[2] != (proyecto or politica.cargar(raiz)["proyecto"]):
            con.execute("ROLLBACK")
            raise politica.Denegado("reserva inexistente, ya cerrada o de otro proyecto")
        if real_usd is None:
            con.execute("UPDATE reservas SET estado='incierta' WHERE id=?", (reserva,))
            con.execute("COMMIT")
            return {"reserva": reserva, "estado": "incierta", "retenido_usd": r[0],
                    "aviso": "costo no verificable: se conserva la reserva y hay que consultar el estado al proveedor"}
        real = float(real_usd)
        con.execute("UPDATE reservas SET estado='conciliada', real=?, cerrado=? WHERE id=?", (real, registro.ahora(), reserva))
        con.execute("COMMIT")
        return {"reserva": reserva, "estado": "conciliada", "real_usd": real, "liberado_usd": round(max(r[0] - real, 0), 6),
                "excedido": real > r[0]}
    finally:
        con.close()


def libro(raiz=None) -> list[dict]:
    if not (politica.dir_estado(raiz) / "gasto" / "libro.sqlite").is_file():
        return []                                   # leer no crea el libro: el diagnóstico es de solo lectura
    con = _con(raiz)
    try:
        cols = ("id", "libro", "trabajo", "proyecto", "maximo", "real", "estado", "creado", "cerrado")
        return [dict(zip(cols, f)) for f in con.execute("SELECT * FROM reservas ORDER BY creado")]
    finally:
        con.close()
