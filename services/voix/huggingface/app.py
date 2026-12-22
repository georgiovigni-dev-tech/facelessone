"""Voix de Faceless One : OmniVoice sur la carte graphique gratuite de Hugging Face (ZeroGPU)."""
import gradio as gr
import numpy as np
import spaces
import torch
from omnivoice import OmniVoice, OmniVoiceGenerationConfig

TEXTE_MAX = 6000
modele = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cuda", dtype=torch.float16)


def duree_gpu(texte, *_):
    """Temps réservé : court pour passer vite dans la file et ménager les 5 minutes par jour."""
    return int(min(120, 20 + len(texte or "") / 25))


@spaces.GPU(duration=duree_gpu)
def calculer(texte, consigne, ref_audio, ref_texte, graine, etapes):
    torch.manual_seed(int(graine))
    options = {}
    if ref_audio:
        options["voice_clone_prompt"] = modele.create_voice_clone_prompt(ref_audio=ref_audio, ref_text=ref_texte)
    elif consigne:
        options["instruct"] = consigne
    son = modele.generate(
        text=texte, language="French",
        generation_config=OmniVoiceGenerationConfig(num_step=int(etapes), guidance_scale=2.0, denoise=True,
                                                    preprocess_prompt=True, postprocess_output=True),
        **options)
    return (np.clip(son[0], -1, 1) * 32767).astype(np.int16)


def parler(texte, consigne, ref_audio, ref_texte, graine, etapes):
    texte = (texte or "").strip()
    if not texte or len(texte) > TEXTE_MAX:
        raise gr.Error(f"Texte vide ou trop long ({TEXTE_MAX} caractères au plus).")
    if ref_audio and not (ref_texte or "").strip():
        raise gr.Error("Il faut le texte exact lu dans l'extrait de voix.")
    return modele.sampling_rate, calculer(texte, (consigne or "").strip(), ref_audio, ref_texte, graine, etapes)


gr.Interface(
    parler,
    [gr.Textbox(label="Texte", lines=6), gr.Textbox(label="Voix inventée (ex. female, young adult)"),
     gr.Audio(label="Extrait de voix à reprendre", type="filepath"), gr.Textbox(label="Texte exact de l'extrait"),
     gr.Number(1, label="Graine", precision=0), gr.Slider(8, 64, 32, step=1, label="Étapes")],
    gr.Audio(label="Voix", format="wav"), title="Faceless One : voix", api_name="parler", flagging_mode="never",
).queue().launch()
