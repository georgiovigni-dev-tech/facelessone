# Tu préfères… ?

## Script
« script » = une intro (« Tu préfères… ? Réponds vite. ») puis 5 dilemmes. Pour chacun : la voix lit A puis B, « trois, deux, un », puis le pourcentage gagnant (« 68 % ont choisi… »). Fin : « Commente ton score. »
Pourcentages vraisemblables, inventés, jamais présentés comme une étude réelle.

## Image
- Écran coupé en deux à l'horizontale : A en haut (rouge), B en bas (bleu), un rond « OU » au centre.
- Chaque option : un grand émoji dessiné en SVG ou une forme simple + le texte en 64 px, centré.
- Compte à rebours 3-2-1 dans le rond central ; puis chaque moitié se remplit en barre jusqu'à son pourcentage, chiffre qui compte.
- Transition entre dilemmes : les deux moitiés glissent hors de l'écran (A vers le haut, B vers le bas).

## Règles communes (worker express)
- 9:16, 1080x1920, 30 i/s. Tout est dessiné en HTML/CSS/SVG dans `scene.html`, piloté par `window.rendre(t)` uniquement.
- Aucun logo, nom ni interface d'une vraie marque (pas de logo Reddit, X, WhatsApp, iMessage…) : cartes génériques, avatars en initiales, pseudos inventés.
- Grandes marges (6 % mini), une seule police sans empattement grasse, contraste fort, rien de collé aux bords.
- Un changement visuel toutes les 2 à 4 s ; entrées nettes (glissement + léger rebond), jamais de fondu gratuit.
