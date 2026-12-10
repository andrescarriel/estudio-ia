#!/usr/bin/env python3
"""Evalúa nemotron-3-nano:4b en CPU con cinco tareas de respuesta conocida (datos ficticios).
Se ejecuta EN LA VM:  python3 /opt/estudio-ia/evaluar_nano.py   Mide segundos, RAM máxima del proceso de Ollama y exactitud por campo."""
from __future__ import annotations
import json, os, re, subprocess, sys, time, urllib.request

OLLAMA = os.environ.get("ESTUDIO_OLLAMA", "http://127.0.0.1:11434")
MODELO = os.environ.get("ESTUDIO_MODELO", "nemotron-3-nano:4b")
ACTA = ("Acta ficticia del 3 de marzo. Asisten Ana Prueba y Luis Ejemplo. Ana enviará el presupuesto revisado el 10 de marzo. "
        "Luis contratará al proveedor de hosting antes del 15 de marzo. El presupuesto aprobado es de 240 dólares: 12 licencias a 20 dólares.")
CASOS = [
    ("clasificar", 'Clasifica en UNA categoría (contrato, factura, reporte, acta, correo, propuesta, otro). JSON {"categoria":...}.', ACTA,
     lambda s: {"categoria": s.get("categoria", "").lower() == "acta"}),
    ("resumir", 'Resume en máximo 2 frases sin añadir datos. JSON {"resumen":...}.', ACTA,
     lambda s: {"menciona_240": "240" in s.get("resumen", ""), "sin_cifras_inventadas": not (set(re.findall(r"\d+", s.get("resumen", ""))) - {"240", "12", "20", "3", "10", "15"})}),
    ("compromisos", 'Extrae compromisos. JSON {"compromisos":[{"responsable":...,"accion":...,"fecha":...}]}.', ACTA,
     lambda s: (lambda c: {"dos_compromisos": len(c) == 2, "ana": any("ana" in str(x.get("responsable", "")).lower() and "10" in str(x.get("fecha", "")) for x in c),
                           "luis": any("luis" in str(x.get("responsable", "")).lower() and "15" in str(x.get("fecha", "")) for x in c)})(s.get("compromisos") or [])),
    ("inconsistencias", 'Señala inconsistencias de cifras. JSON {"inconsistencias":[{"descripcion":...}]}.',
     "Informe ficticio: se vendieron 12 unidades a 20 dólares cada una. El total facturado fue de 260 dólares.",
     lambda s: (lambda t: {"detecta": bool(s.get("inconsistencias")), "cita_240_o_260": "240" in t or "260" in t})(json.dumps(s, ensure_ascii=False))),
    ("objeciones", 'Da 2 objeciones a la propuesta. JSON {"objeciones":[{"objecion":...}]}.',
     "Propuesta ficticia: subir el precio de 20 a 25 dólares porque la última semana se vendieron 12 unidades.",
     lambda s: {"dos": len(s.get("objeciones") or []) >= 2, "sin_cifras_inventadas": not (set(re.findall(r"\d+", json.dumps(s))) - {"20", "25", "12", "1", "2"})}),
]


def rss_ollama_mb() -> int:
    try:
        out = subprocess.run(["ps", "-C", "ollama", "-o", "rss="], capture_output=True, text=True).stdout
        return sum(int(x) for x in out.split()) // 1024
    except Exception:
        return -1


def main() -> None:
    filas, pico = [], 0
    for nombre, instr, texto, medir in CASOS:
        cuerpo = json.dumps({"model": MODELO, "stream": False, "format": "json", "think": False, "options": {"num_ctx": 4096, "temperature": 0, "num_predict": 400},
                             "messages": [{"role": "system", "content": instr}, {"role": "user", "content": texto}]}).encode()
        t0 = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(OLLAMA + "/api/chat", cuerpo, {"Content-Type": "application/json"}), timeout=900) as r:
                d = json.loads(r.read())
            s = json.loads(d["message"]["content"])
            campos = medir(s if isinstance(s, dict) else {})
            err = None
        except Exception as e:
            campos, err, d = {}, type(e).__name__, {}
        pico = max(pico, rss_ollama_mb())
        filas.append({"tarea": nombre, "segundos": round(time.time() - t0, 1), "tokens_s": round(d.get("eval_count", 0) / max(d.get("eval_duration", 1) / 1e9, 1e-9), 1) if d else None,
                      "campos": campos, "aciertos": f"{sum(campos.values())}/{len(campos)}" if campos else "0/0", "error": err})
    tot = sum(sum(f["campos"].values()) for f in filas); n = sum(len(f["campos"]) for f in filas)
    print(json.dumps({"modelo": MODELO, "ram_max_ollama_mb": pico, "exactitud_campos": f"{tot}/{n}", "tareas": filas,
                      "criterio": "Conservar Nano solo en tareas con todos los campos correctos. Nunca como autoridad sobre cifras, contratos o aprobaciones."}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
