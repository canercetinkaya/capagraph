"""Separate discovery vocabulary from product-specific acceptance criteria."""
import json
from pathlib import Path
from functools import lru_cache


@lru_cache(maxsize=1)
def catalog():
    return json.loads((Path(__file__).resolve().parents[2]/"config/functional_queries.json").read_text())


def facets(node,label):
    return list(catalog().get(node) or [label])


def review_target(node,label):
    parts=facets(node,label)
    return ("Functional checks: "+" / ".join(parts)+". Original scope: "+label+
            ". Judge behavior, regardless of branding. Preserve explicit platform, edition, "
            "protocol and quantity requirements. Similar names alone prove nothing. "
            "Evaluate each check separately. Missing required scope precludes full support. "
            "An adjacent capability is insufficient.")


def queries(name,parts,hint,aliases):
    return list(dict.fromkeys([f"{name} {part} administration guide" for part in parts]+
        [f"{name} {hint} license requirements"]+[f"{name} {a} configuration" for a in aliases]))
