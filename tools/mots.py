import sys, json, whisper
m = whisper.load_model("small")
r = m.transcribe(sys.argv[1], language="fr", word_timestamps=True, initial_prompt="Les six verres du marché. Un verre plein, un verre vide. Le deuxième verre, le cinquième verre.")
mots = [{"m": w["word"].strip(), "a": round(w["start"], 2), "b": round(w["end"], 2)} for s in r["segments"] for w in s["words"]]
json.dump({"texte": r["text"], "mots": mots}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(mots), "mots ;", mots[0], "…", mots[-1])
