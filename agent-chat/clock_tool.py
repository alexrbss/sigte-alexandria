import re
import time
from datetime import datetime, timezone
from typing import Literal
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

from strands import tool

REFERENCE = "https://relogio.ntp.br/horacerta/glight.php"
TIME_ENDPOINT = "https://relogio.ntp.br/horacerta/s.php"
BrazilZone = Literal["America/Sao_Paulo", "America/Fortaleza", "America/Manaus",
                    "America/Rio_Branco", "America/Noronha"]
ZONE_LABELS = {
    "America/Sao_Paulo": "Horário de Brasília",
    "America/Fortaleza": "Fortaleza e Alexandria (RN)",
    "America/Manaus": "Manaus (AM)",
    "America/Rio_Branco": "Rio Branco (AC)",
    "America/Noronha": "Fernando de Noronha (PE)",
}


@tool
def consultar_hora_brasil(fuso: BrazilZone = "America/Sao_Paulo") -> dict:
    """Consulta agora o relógio de referência do NTP.br e converte a hora para o fuso brasileiro solicitado.

    Args:
        fuso: Fuso IANA da região. Use America/Sao_Paulo para o horário de Brasília.
    """
    if fuso not in ZONE_LABELS:
        return {"status": "fuso_nao_disponivel"}

    # Solicita o timestamp UTC ao mesmo serviço chamado pelo JavaScript do relógio.
    request = Request(f"{TIME_ENDPOINT}?zone=0&ltime={time.time_ns() // 1_000_000}",
                      headers={"Cache-Control": "no-cache"})
    try:
        with urlopen(request, timeout=3) as response:
            result = response.read(80).decode("ascii").strip()
        match = re.fullmatch(r"\d{2}:\d{2}:\d{2}#(\d{13})", result)
        if match is None:
            raise ValueError("Formato inesperado do relógio")
        timestamp = int(match[1]) / 1000
        if abs(time.time() - timestamp) > 60:
            raise ValueError("Resposta do relógio desatualizada")
        local = datetime.fromtimestamp(timestamp, timezone.utc).astimezone(ZoneInfo(fuso))
    except (OSError, ValueError):
        print("ntp_clock_unavailable")
        return {"status": "indisponivel", "fonte": REFERENCE}

    print("ntp_clock_ok")
    offset = local.strftime("%z")
    return {"status": "ok", "hora": local.strftime("%H:%M:%S"),
            "data": local.strftime("%d/%m/%Y"), "fuso": ZONE_LABELS[fuso],
            "offset": f"UTC{offset[:3]}:{offset[3:]}", "fonte": REFERENCE}
