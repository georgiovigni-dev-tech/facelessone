# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["soundfile", "numpy", "gradio_client", "supertonic"]
# ///
"""Voix off d'un projet, fabriquée ici, gratuite et sans limite.

  uv run tools/voix.py <dossier> --voix femme-jeune            lit projets/<dossier>/SCRIPT.md (« ## Script »)
  uv run tools/voix.py --essai "Bonjour" --voix homme-age      un simple extrait (audio/essais/)
  uv run tools/voix.py --liste

--moteur auto (défaut) : la carte graphique gratuite en ligne d'abord (rapide, limitée par jour),
puis ce PC pour la suite (sans limite, même voix). « web » ou « pc » force l'un des deux.
Chaque morceau fini est gardé : une commande coupée reprend où elle s'était arrêtée.
"""
import argparse, datetime, hashlib, json, re, shutil, subprocess, sys, time
from pathlib import Path
import numpy as np
import soundfile as sf

RACINE = Path(__file__).resolve().parent.parent
BASE = Path.home() / ".faceless-one" / "voix"
CATALOGUE = json.loads((RACINE / "formats" / "voix.json").read_text("utf8"))
ESPACE = "georgiovignizogbin/faceless-voix"
SR = 24000


def script_du_projet(d: Path) -> str:
    md = (d / "SCRIPT.md").read_text("utf8")
    m = re.search(r"^## Script[^\n]*\n(.*?)(?=^## |\Z)", md, re.S | re.M)
    if not m:
        sys.exit("Pas de section « ## Script » dans SCRIPT.md")
    lignes = [re.sub(r"[*_`]", "", l).strip() for l in m[1].splitlines()]
    return "\n".join(l for l in lignes if l and not l.startswith(("#", ">", "|", "<!--")))


def morceaux(texte: str, maxi: int) -> list[str]:
    """Coupe aux fins de phrase : jamais au milieu, pour garder une intonation juste."""
    phrases = [p.strip() for l in texte.splitlines() for p in re.split(r"(?<=[.!?…])\s+", l) if p.strip()]
    sortie: list[str] = []
    for p in phrases:
        if sortie and len(sortie[-1]) + len(p) + 1 <= maxi:
            sortie[-1] += " " + p
        else:
            sortie.append(p)
    return sortie


def rogner(a: np.ndarray, sr: int) -> np.ndarray:
    fort = np.flatnonzero(np.abs(a) > 0.01)
    return a[max(0, fort[0] - sr // 20): fort[-1] + sr // 10] if len(fort) else a


class LimiteWeb(Exception):
    pass


def insister(f):
    """Une connexion lente n'est pas une limite atteinte : on réessaie avant de renoncer."""
    for essai in range(4):
        try:
            return f()
        except Exception as e:
            reseau = re.search(r"timed? ?out|handshake|connect|getaddrinfo|EOF|disconnected", str(e) or type(e).__name__, re.I)
            if essai == 3 or not reseau:
                raise LimiteWeb(str(e)[:150])
            time.sleep(3 * (essai + 1))


class Web:
    def __init__(self):
        from gradio_client import Client
        env = (RACINE / ".env").read_text("utf8") if (RACINE / ".env").exists() else ""
        m = re.search(r'^HF_TOKEN="?([^"\s]+)', env, re.M)
        if not m:
            raise LimiteWeb("HF_TOKEN absent de .env")
        self.c = insister(lambda: Client(ESPACE, token=m[1], verbose=False, httpx_kwargs={"timeout": 60}))

    def dire(self, texte, voix, sortie):
        from gradio_client import handle_file
        ref = BASE / "bibliotheque" / voix
        r = insister(lambda: self.c.predict(texte, "", handle_file(str(ref.with_suffix(".wav"))), ref.with_suffix(".txt").read_text("utf8"), 1, 32, api_name="/parler"))
        shutil.copy(r, sortie)


def dire_pc(texte, voix, sortie, etapes):
    exe = BASE / "moteur" / "omnivoice-tts.exe"
    if not exe.exists():
        sys.exit(f"Moteur local absent : {exe}")
    ref = BASE / "bibliotheque" / voix
    r = subprocess.run([str(exe), "--model", str(BASE / "modeles/omnivoice-base-Q8_0.gguf"),
                        "--codec", str(BASE / "modeles/omnivoice-tokenizer-Q8_0.gguf"), "--lang", "French", "--seed", "1",
                        "--steps", str(etapes), "--ref-wav", str(ref.with_suffix(".wav")), "--ref-text", str(ref.with_suffix(".txt")),
                        "-o", str(sortie)], input=texte.encode("utf8"), capture_output=True)
    if r.returncode or not sortie.exists():
        sys.exit("Moteur local en échec : " + r.stderr.decode("utf8", "replace")[-800:])


def fabriquer(texte, voix, moteur, etapes, travail: Path) -> tuple[np.ndarray, int]:
    v = CATALOGUE[voix]
    travail.mkdir(parents=True, exist_ok=True)
    supertonic = v["moteur"] == "supertonic"
    parts = morceaux(texte, 220)
    web = st = None
    sons, sr = [], SR
    for i, p in enumerate(parts, 1):
        cle = hashlib.sha256(f"{voix}|{etapes}|{p}".encode()).hexdigest()[:16]
        f = travail / f"{cle}.wav"
        t, ou = time.time(), "déjà fait"
        if not f.exists():
            tmp = f.with_name(f"{cle}.tmp.wav")
            if supertonic:
                if st is None:
                    from supertonic import TTS
                    st = TTS(auto_download=True)
                a = st.synthesize(p, voice_style=st.get_voice_style(voice_name=v["id"]), lang="fr")[0]
                sf.write(tmp, np.asarray(a, "float32").squeeze(), getattr(st, "sample_rate", 44100)); ou = "PC"
            else:
                if moteur != "pc":
                    try:
                        web = web or Web(); web.dire(p, voix, tmp); ou = "web"
                    except LimiteWeb as e:
                        if moteur == "web":
                            sys.exit(f"Voix en ligne indisponible : {e}")
                        print(f"  en ligne indisponible ({e}) : je continue sur ce PC", flush=True); moteur = "pc"
                if ou != "web":
                    dire_pc(p, voix, tmp, etapes); ou = "PC"
            tmp.replace(f)
        a, sr = sf.read(f, dtype="float32")
        if a.ndim > 1:
            a = a.mean(1)
        a = rogner(a, sr); sons.append(a)
        print(f"  {i}/{len(parts)} · {len(a) / sr:.1f} s de voix · {ou} · {time.time() - t:.0f} s", flush=True)
        if i < len(parts):
            sons.append(np.zeros(int(sr * 0.28), "float32"))
    return np.concatenate(sons), sr


def en_mp3(wav: Path, mp3: Path):
    mp3.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "44100", "-ac", "2", "-b:a", "192k", str(mp3)], check=True)


def main():
    sys.stdout.reconfigure(encoding="utf8")
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("dossier", nargs="?"); a.add_argument("--voix", default="femme-jeune", choices=list(CATALOGUE))
    a.add_argument("--moteur", default="auto", choices=["auto", "web", "pc"]); a.add_argument("--etapes", type=int, default=10, help="qualité sur ce PC (10 rapide, 16 ou 32 plus fine)")
    a.add_argument("--essai"); a.add_argument("--liste", action="store_true")
    o = a.parse_args()
    if o.liste:
        for k, v in CATALOGUE.items():
            print(f"{k:15} {v['nom']}{'  ★' if v.get('preferee') else ''}")
        return
    st = datetime.datetime.now().strftime("%Y%m%d-%H%M%S"); t = time.time()
    if o.essai:
        son, sr = fabriquer(o.essai, o.voix, o.moteur, o.etapes, BASE / "travail" / "essais")
        w = BASE / "travail" / f"essai-{st}.wav"; sf.write(w, son, sr)
        mp3 = RACINE / "audio" / "essais" / f"{o.voix}-{st}.mp3"; en_mp3(w, mp3); w.unlink()
        print(f"{mp3} · {len(son) / sr:.1f} s de voix en {time.time() - t:.0f} s"); return
    if not o.dossier or not re.fullmatch(r"[\w-]+", o.dossier):
        sys.exit("Donne le dossier du projet (ex. six-verres)")
    d = RACINE / "projets" / o.dossier
    son, sr = fabriquer(script_du_projet(d), o.voix, o.moteur, o.etapes, BASE / "travail" / o.dossier)
    orig = RACINE / "audio" / "originaux" / f"{o.dossier}-{st}.wav"; orig.parent.mkdir(parents=True, exist_ok=True); sf.write(orig, son, sr)
    mp3 = RACINE / "audio" / f"{o.dossier}.mp3"
    if mp3.exists():  # rien n'est perdu : même rangement que le studio
        (RACINE / "audio" / "anciennes").mkdir(exist_ok=True); shutil.move(mp3, RACINE / "audio" / "anciennes" / f"{o.dossier}-{st}.mp3")
    en_mp3(orig, mp3)
    if (d / "mots.json").exists():  # calée sur l'ancienne voix
        (d / "mots.json").replace(d / "mots.ancien.json")
    (d / "voix.json").write_text(json.dumps({"fichier": f"audio/{o.dossier}.mp3", "original": f"audio/originaux/{orig.name}",
        "nom": f"{CATALOGUE[o.voix]['nom']} ({CATALOGUE[o.voix]['moteur']})", "voix": o.voix, "duree": round(len(son) / sr, 1),
        "recu": datetime.datetime.now(datetime.timezone.utc).isoformat()}, ensure_ascii=False, indent=2), "utf8")
    print(f"Voix prête : audio/{o.dossier}.mp3 · {len(son) / sr:.1f} s de voix en {time.time() - t:.0f} s")


if __name__ == "__main__":
    main()
