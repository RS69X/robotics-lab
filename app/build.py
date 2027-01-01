"""Lit parcours.txt, contrôle la couverture (chaque notion dans au moins trois sous-projets et deux projets), écrit data.js et les tableaux Markdown.
Usage : python3 -I build.py <parcours.txt> <dossier data.js> <dossier sorties>"""
import json
import sys
from collections import OrderedDict, defaultdict

src, js_dir, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
import os, shutil
os.makedirs(js_dir, exist_ok=True); os.makedirs(out_dir, exist_ok=True)
# Page et script de l'application : copiés à côté de data.js quand la sortie est un autre dossier.
_ici = os.path.dirname(os.path.abspath(__file__))
for _f in ("index.html", "app.js"):
    if os.path.exists(os.path.join(_ici, _f)) and os.path.abspath(js_dir) != _ici:
        shutil.copy(os.path.join(_ici, _f), os.path.join(js_dir, _f))

themes = OrderedDict()      # code -> {code, nom, perimetre, competences: [...]}
comp_of = {}                # code compétence -> dict
notions = OrderedDict()     # code -> {code, nom, theme, comp}
projets = OrderedDict()     # code -> dict
errors = []

for ln, raw in enumerate(open(src, encoding="utf-8"), 1):
    line = raw.rstrip("\n")
    if not line.strip() or line.startswith("#"):
        continue
    f = line.split("|")
    k = f[0]
    if k == "T":
        themes[f[1]] = {"code": f[1], "nom": f[2], "perimetre": f[3], "presentation": [], "competences": []}
    elif k == "D":
        themes[f[1]]["presentation"].append(f[2])
    elif k == "C":
        th = "".join(c for c in f[1] if c.isalpha())
        c = {"code": f[1], "nom": f[2], "desc": f[3] if len(f) > 3 else "", "notions": []}
        themes[th]["competences"].append(c)
        comp_of[f[1]] = c
    elif k == "N":
        cc = f[1].split(".")[0]
        th = "".join(c for c in cc if c.isalpha())
        if f[1] in notions:
            errors.append(f"l.{ln} notion en double {f[1]}")
        n = {"code": f[1], "nom": f[2], "desc": f[3] if len(f) > 3 else ""}
        comp_of[cc]["notions"].append(n)
        notions[f[1]] = {"code": f[1], "nom": f[2], "theme": th, "comp": cc}
    elif k in ("P", "F"):
        a, b = f[5].split("-")
        projets[f[1]] = {
            "code": f[1], "nom": f[2], "court": f[3], "niveau": int(f[4]),
            "we": [int(a), int(b)], "needs": f[6].split() if f[6].strip() else [],
            "pitch": f[7], "final": k == "F", "materiel": "", "essais": [], "conseille": [], "sous": [],
        }
    elif k == "R":
        projets[f[1]]["conseille"].append({"code": f[2], "motif": f[3]})
    elif k == "M":
        projets[f[1]]["materiel"] = f[2]
    elif k == "E":
        projets[f[1]]["essais"].append(f[2])
    elif k == "S":
        p = projets[f[1]]
        if f[2] not in themes:
            errors.append(f"l.{ln} thématique inconnue {f[2]}")
        ns = f[5].split()
        for n in ns:
            if n not in notions:
                errors.append(f"l.{ln} notion inconnue {n}")
        sid = f"{f[1]}.{f[2]}"
        k2 = 2
        while any(s["id"] == sid for s in p["sous"]):
            sid = f"{f[1]}.{f[2]}{k2}"
            k2 += 1
        p["sous"].append({"id": sid, "theme": f[2], "nom": f[3], "desc": f[4], "notions": ns})
    else:
        errors.append(f"l.{ln} ligne non reconnue")

for p in projets.values():
    for n in p["needs"] + [c["code"] for c in p["conseille"]]:
        if n not in projets:
            errors.append(f"prérequis inconnu {n} pour {p['code']}")
    if not p["final"]:
        present = [s["theme"] for s in p["sous"]]
        for t in themes:
            if present.count(t) < 1:
                errors.append(f"{p['code']} : thématique {t} absente")

_w = {}; _wp = {}
for p in projets.values():
    for s_ in p["sous"]:
        if len(s_["notions"]) > 6:
            errors.append(f"{s_['id']} : plus de 6 notions")
        for n in s_["notions"]:
            _w[n] = _w.get(n, 0) + 1
            _wp.setdefault(n, set()).add(p["code"])
for n in notions:
    if _w.get(n, 0) < 3:
        errors.append(f"notion {n} travaillée {_w.get(n, 0)} fois (minimum 3)")
    if len(_wp.get(n, ())) < 2:
        errors.append(f"notion {n} travaillée dans {len(_wp.get(n, ()))} projet (minimum 2)")

# Fiches rédigées : un fichier par projet dans le dossier fiches/, à côté de parcours.txt.
import os, glob, re
def lire_fiche(lignes):
    secs = []; bloc = None
    def clos():
        nonlocal bloc
        bloc = None
    for l in lignes:
        if l.startswith('## '):
            secs.append({"titre": l[3:].strip(), "blocs": []}); clos(); continue
        if not secs:
            continue
        B = secs[-1]["blocs"]
        if l.startswith('### '):
            B.append({"k": 'h', "t": l[4:].strip()}); clos(); continue
        if not l.strip():
            clos(); continue
        m = re.match(r'^(- |\d+\. |\[ \] )(.*)$', l)
        if m:
            k = 'ul' if m.group(1) == '- ' else ('cases' if m.group(1).startswith('[') else 'ol')
            if not bloc or bloc["k"] != k:
                bloc = {"k": k, "l": []}; B.append(bloc)
            bloc["l"].append(m.group(2).strip()); continue
        if l.startswith('>'):
            t = l[1:].strip()
            if not bloc or bloc["k"] != 'note':
                bloc = {"k": 'note', "l": []}; B.append(bloc)
            if t:
                if bloc.get("_neuf", True): bloc["l"].append(t); bloc["_neuf"] = False
                else: bloc["l"][-1] += ' ' + t
            else:
                bloc["_neuf"] = True
            continue
        if not bloc or bloc["k"] != 'p':
            bloc = {"k": 'p', "t": l.strip()}; B.append(bloc)
        else:
            bloc["t"] += ' ' + l.strip()
    for s_ in secs:
        for b_ in s_["blocs"]:
            b_.pop("_neuf", None)
    return secs

nb_fiches = 0
for fp in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(src)), "fiches", "*.txt"))):
    code = os.path.splitext(os.path.basename(fp))[0]
    if code not in projets:
        errors.append(f"fiches/{code}.txt : projet inconnu"); continue
    pj = projets[code]; cible = None; tampon = []
    def range_fiche():
        global nb_fiches
        if cible is None: return
        secs = lire_fiche(tampon)
        for s_ in secs:
            for b_ in s_["blocs"]:
                for txt in ([b_["t"]] if b_["k"] in ('p', 'h') else b_["l"]):
                    for ref in re.findall(r'\[\[(.+?)\]\]', txt):
                        if not (ref in notions or any(x["nom"] == ref for x in pj["sous"]) or any(q["nom"] == ref for q in projets.values())):
                            errors.append(f"fiches/{code}.txt : renvoi inconnu [[{ref}]]")
        cible["fiche"] = secs; nb_fiches += 1
    for l in open(fp, encoding="utf-8").read().split("\n"):
        if l.startswith('#') and not l.startswith('##'):
            continue
        if l.startswith('= '):
            range_fiche(); tampon = []
            if l.strip() == '= PROJET':
                cible = pj
            else:
                nom = l[len('= SOUS '):].strip()
                r = [x for x in pj["sous"] if x["nom"] == nom]
                if len(r) != 1:
                    errors.append(f"fiches/{code}.txt : sous-projet inconnu « {nom} »"); cible = None
                else:
                    cible = r[0]
            continue
        tampon.append(l)
    range_fiche()

if errors:
    print("ERREURS :")
    for e in errors:
        print("  ", e)
    sys.exit(1)


def closure(code, acc=None):
    acc = OrderedDict() if acc is None else acc
    for n in projets[code]["needs"]:
        if n not in acc:
            closure(n, acc)
            acc[n] = True
    return list(acc)


where = defaultdict(list)   # notion -> [(projet, sous-projet)]
for p in projets.values():
    for s in p["sous"]:
        for n in s["notions"]:
            where[n].append((p["code"], s["id"]))

tronc = [p for p in projets.values() if not p["final"]]
finals = [p for p in projets.values() if p["final"]]
cov_tronc = {n for p in tronc for s in p["sous"] for n in s["notions"]}
cov_all = set(where)
non_couvertes = [n for n in notions if n not in cov_all]
spec = [n for n in notions if n in cov_all and n not in cov_tronc]

print(f"thématiques {len(themes)} · compétences {len(comp_of)} · notions {len(notions)}")
print(f"projets du tronc {len(tronc)} · objets finaux {len(finals)} · sous-projets "
      f"{sum(len(p['sous']) for p in projets.values())} (tronc {sum(len(p['sous']) for p in tronc)})")
print(f"notions couvertes {len(cov_all)}/{len(notions)} · par le tronc {len(cov_tronc)} · "
      f"par les seuls objets finaux {len(spec)}")
print("non couvertes :", non_couvertes)
print("spécialisation :", spec)
print()
print("thématique  compétences notions  passages  (passages = nb de sous-projets qui travaillent une notion de la thématique)")
for t in themes.values():
    ns = [n["code"] for c in t["competences"] for n in c["notions"]]
    print(f"  {t['code']:4} {len(t['competences']):5} {len(ns):8} {sum(len(where[n]) for n in ns):9}")
print()
seen = set()
print("projet      sous-projets  notions  nouvelles  week-ends")
for p in projets.values():
    ns = {n for s in p["sous"] for n in s["notions"]}
    new = ns - seen
    if not p["final"]:
        seen |= ns
    print(f"  {p['code']:3} {p['court']:18} {len(p['sous']):3} {len(ns):8} {len(new):9}   {p['we'][0]}-{p['we'][1]}")
print(f"tronc entier : {sum(p['we'][0] for p in tronc)}-{sum(p['we'][1] for p in tronc)} week-ends")
print()
print("itinéraires (objet final : projets, week-ends, notions couvertes)")
itin = {}
for p in finals:
    path = closure(p["code"]) + [p["code"]]
    ns = {n for c in path for s in projets[c]["sous"] for n in s["notions"]}
    lo = sum(projets[c]["we"][0] for c in path)
    hi = sum(projets[c]["we"][1] for c in path)
    itin[p["code"]] = {"path": path, "we": [lo, hi], "notions": len(ns)}
    print(f"  {p['court']:18} {' '.join(path):28} {lo}-{hi} week-ends  {len(ns)}/{len(notions)} notions "
          f"({round(100 * len(ns) / len(notions))} %)")
once = [n for n in notions if len(where[n]) == 1]
print(f"\nnotions travaillées une seule fois : {len(once)}")
for n in once:
    print(f"   {n:8} {notions[n]['nom'][:60]:60} {where[n][0][1]}")
prj1 = [n for n in notions if len({pc for pc, _ in where[n]}) == 1]
print(f"notions travaillées dans un seul projet : {len(prj1)} -> {' '.join(prj1)}")
passes = sorted(len(where[n]) for n in notions)
print(f"passages par notion : min {passes[0]} · médiane {passes[len(passes)//2]} · max {passes[-1]}")
big = [(len(s['notions']), s['id']) for p in projets.values() for s in p['sous'] if len(s['notions']) > 6]
print("sous-projets de plus de 6 notions :", sorted(big, reverse=True))

import re


def typo(v):
    """Typographie française pour l'affichage : apostrophes courbes, espaces insécables avant la ponctuation haute et les unités."""
    if isinstance(v, str):
        v = v.replace("'", "\u2019")
        v = re.sub(r" ([;?!])", "\u202f\\1", v)
        v = v.replace(" :", "\u00a0:").replace("\u00ab ", "\u00ab\u00a0").replace(" \u00bb", "\u00a0\u00bb")
        return re.sub(r"(?<=\d) (?=(?:s|h|V|A|mm|cm|m|g|Hz|min)\b|%|°C|€)", "\u00a0", v)
    if isinstance(v, list):
        return [typo(x) for x in v]
    if isinstance(v, dict):
        return {k: typo(x) for k, x in v.items()}
    return v


data = typo({"themes": list(themes.values()), "projets": list(projets.values())})
with open(f"{js_dir}/data.js", "w", encoding="utf-8") as fh:
    fh.write("// Généré depuis parcours.txt par build.py : ne pas éditer à la main.\n")
    fh.write("window.PARCOURS = ")
    fh.write(json.dumps(data, ensure_ascii=False, indent=1).replace("<", "\\u003c"))
    fh.write(";\n")

court = {p["code"]: p["court"] for p in projets.values()}
md = ["# Taxonomie des notions", "",
      f"{len(notions)} notions, {len(comp_of)} compétences et {len(themes)} thématiques. Chaque notion nomme les "
      "projets où elle est travaillée ; celles que seul un objet final travaille sont dites de spécialisation.", ""]
for t in themes.values():
    md += [f"## {t['code']} · {t['nom']}", "", t["perimetre"] + ".", "",
           "| Compétence | Notion | Travaillée dans |", "| --- | --- | --- |"]
    for c in t["competences"]:
        for i, n in enumerate(c["notions"]):
            ps = []
            for pc, _ in where[n["code"]]:
                if court[pc] not in ps:
                    ps.append(court[pc])
            tag = " (spécialisation)" if n["code"] in spec else ""
            md.append(f"| {c['code'] + ' ' + c['nom'] if i == 0 else ''} | {n['code']} {n['nom']} | {', '.join(ps)}{tag} |")
    md.append("")
open(f"{out_dir}/taxonomie.md", "w", encoding="utf-8").write("\n".join(md))

md = ["# Projets et sous-projets", "",
      "Chaque projet du tronc compte au moins un sous-projet par thématique, parfois deux. "
      "Les codes renvoient à la taxonomie.", ""]
num = 0
for p in projets.values():
    if p["final"]:
        titre = f"## Objet final · {p['nom']}"
    else:
        num += 1
        titre = f"## {num} · {p['nom']}"
    pre = ", ".join(projets[n]["nom"].lower() for n in p["needs"]) or "aucun"
    md += [titre, "", p["pitch"], "",
           f"Prérequis : {pre}. Durée : {p['we'][0]} à {p['we'][1]} week-ends. Matériel : {p['materiel'][0].lower() + p['materiel'][1:]}",
           ""]
    for c in p["conseille"]:
        md += [f"Conseillé avant : {projets[c['code']]['nom'].lower()}. {c['motif']}", ""]
    md += ["Essais de sortie :", ""]
    md += [f"- {e}" for e in p["essais"]]
    md += ["", "| Thématique | Sous-projet | Ce qu'on fait | Notions |", "| --- | --- | --- | --- |"]
    for s in p["sous"]:
        md.append(f"| {s['theme']} | {s['nom']} | {s['desc']} | {', '.join(s['notions'])} |")
    md.append("")
open(f"{out_dir}/projets.md", "w", encoding="utf-8").write("\n".join(md))
json.dump({"itin": itin, "spec": spec, "once": once, "notions": len(notions), "competences": len(comp_of),
           "sous": sum(len(p["sous"]) for p in projets.values()),
           "sous_tronc": sum(len(p["sous"]) for p in tronc),
           "we_tronc": [sum(p["we"][0] for p in tronc), sum(p["we"][1] for p in tronc)]}, open(f"{out_dir}/stats.json", "w", encoding="utf-8"), ensure_ascii=False)
