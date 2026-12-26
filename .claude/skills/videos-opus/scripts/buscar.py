#!/usr/bin/env python3
"""Busca prompts en la biblioteca awesome-opus5-5-videos (se descarga sola).

  buscar.py                          resumen de categorías y etiquetas
  buscar.py logo reveal              busca palabras (todas deben aparecer)
  buscar.py -c explainer -t svg      filtra por categoría / tecnología
  buscar.py --ver SLUG               muestra el prompt completo
  buscar.py --actualizar             trae la última versión
"""
import argparse
import collections
import json
import os
import subprocess
import sys

REPO = "https://github.com/yihui-dev/awesome-opus5-5-videos"
CACHE = os.path.join(
    os.environ.get("XDG_CACHE_HOME") or os.path.expanduser("~/.cache"),
    "awesome-opus5-5-videos",
)


def git(*args):
    try:
        subprocess.run(["git", *args], check=True, stdout=sys.stderr)
    except (OSError, subprocess.CalledProcessError) as e:
        sys.exit(f"No se pudo descargar la biblioteca: {e}")


def cargar(actualizar):
    datos = os.path.join(CACHE, "data", "videos.json")
    if not os.path.exists(datos):
        git("clone", "-q", "--depth", "1", REPO, CACHE)
    elif actualizar:
        git("-C", CACHE, "pull", "-q", "--ff-only")
    with open(datos, encoding="utf-8") as f:
        return json.load(f)


def main():
    p = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    p.add_argument("palabras", nargs="*")
    p.add_argument("-c", "--categoria", choices=["motion", "explainer", "3d", "interactive"])
    p.add_argument("-t", "--tec", help="canvas, svg, threejs, shader, gsap, css...")
    p.add_argument("-n", type=int, default=15, help="máximo de resultados")
    p.add_argument("--parciales", action="store_true",
                   help="incluye entradas sin el prompt completo")
    p.add_argument("--ver", metavar="SLUG")
    p.add_argument("--actualizar", action="store_true")
    a = p.parse_args()
    videos = cargar(a.actualizar)

    if a.ver:
        v = next((v for v in videos if v["slug"] == a.ver), None)
        if not v:
            sys.exit(f"No existe: {a.ver}")
        aviso = "  [PROMPT PARCIAL]" if v["prompt_partial"] else ""
        print(f"@{v['author']} · {v['category']} · {', '.join(v['tech_tags'])}{aviso}")
        print(f"Original: {v['post_url']}\n\n{v['prompt']}")
        return

    if not (a.palabras or a.categoria or a.tec):
        parciales = sum(v["prompt_partial"] for v in videos)
        print(f"{len(videos)} prompts ({parciales} parciales) en {CACHE}")
        print("Categorías:", dict(collections.Counter(v["category"] for v in videos)))
        print("Tecnologías:", dict(collections.Counter(
            t for v in videos for t in v["tech_tags"]).most_common()))
        return

    palabras = [w.lower() for w in a.palabras]
    res = [
        v for v in videos
        if (a.parciales or not v["prompt_partial"])
        and (not a.categoria or v["category"] == a.categoria)
        and (not a.tec or a.tec in v["tech_tags"])
        and all(w in (v["prompt"] + " " + v["author"]).lower() for w in palabras)
    ]
    # Más menciones primero; a igualdad, el prompt más detallado.
    res.sort(key=lambda v: (-sum(v["prompt"].lower().count(w) for w in palabras),
                            -len(v["prompt"])))
    print(f"{len(res)} resultados")
    for v in res[: a.n]:
        print(f"\n{v['slug']}  [{v['category']}; {', '.join(v['tech_tags'])}; "
              f"{len(v['prompt'])} car.]\n  {' '.join(v['prompt'].split())[:180]}")


if __name__ == "__main__":
    main()
