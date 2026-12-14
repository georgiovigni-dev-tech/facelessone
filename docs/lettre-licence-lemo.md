# Demande de licence commerciale — Lemo-Opuscar

> ⚠ **Rien à faire pour l'instant. Cette lettre n'est plus nécessaire.**
> Décision du 2026-12-07 : Faceless One est hébergé pour un seul utilisateur, son
> propriétaire. Pas d'inscriptions, pas de paiement, donc pas d'usage commercial, donc pas de
> licence à demander. Ce fichier est gardé pour le jour où le service s'ouvrirait à des
> utilisateurs payants — et pour le tableau des licences ci-dessous, qui reste exact.

**Si ce jour arrive**, envoie-la toi-même à `lemomo.studio@gmail.com` (je ne l'ai pas
envoyée), après avoir remplacé ce qui est entre crochets : `[ton nom]`, `[adresse du site]`.

---

## Pourquoi cette lettre

Dans la bibliothèque Lemo-Opuscar, tout n'a pas la même licence. Le `REUSE.toml` du dépôt le
dit clairement :

| Ce que c'est | Licence | Utilisable dans Faceless One ? |
|---|---|---|
| Le code, et les `style.json` | MIT | **Oui**, sans rien demander |
| **Tous les fichiers `.md`** (les descriptions des 99 styles) | **CC BY-NC 4.0** | **Non** sans accord écrit |
| Les médias de démonstration | CC BY 4.0 | Oui, avec attribution |

« NC » veut dire *non commercial*. Un SaaS est commercial, même gratuit au début. C'est donc
l'accord sur les `.md` qu'il faut obtenir.

**Rappel de la règle qu'on s'est fixée** : aucun `.md` de la bibliothèque Lemo n'entre dans
le dépôt, ni dans la base, ni dans une réponse d'API. Les *noms* des styles sont des faits et
peuvent être cités ; leurs descriptions non.

---

## Le message (version anglaise, à envoyer)

> **Subject:** Commercial licence request — Lemo-Opuscar styles for a SaaS
>
> Hello,
>
> My name is [ton nom]. I am building **Faceless One**, a web application that helps creators
> produce short videos. It is a paid service.
>
> I would like to use the Lemo-Opuscar style library inside it. I understand from your
> `REUSE.toml` that the code and the `style.json` files are MIT licensed, but that every `.md`
> file — including the style guides that describe the 99 styles — is CC BY-NC 4.0, which does
> not cover a commercial service.
>
> I am therefore writing to ask about a commercial licence.
>
> Concretely, here is what I would like to do:
>
> - Render videos **on my own servers**, using the Lemo-Opuscar styles, for my users.
> - My users would never receive any Lemo-Opuscar file. They describe a video; my service
>   returns a finished MP4.
> - I would credit Lemo-Opuscar, and the individual style authors where they are named
>   (for example EianLu for *memphis-diorama*, 2nd1st for *crayon-world*), in whatever form
>   you prefer.
>
> Could you tell me:
>
> 1. Whether a commercial licence is available, and on what terms?
> 2. What it would cost, and how it is billed (one-off, yearly, per user…)?
> 3. Whether it covers all 99 styles or only some of them?
>
> Until I hear from you, I am keeping the Lemo-Opuscar styles switched off in my service.
> Nothing is published with them.
>
> Thank you for your work on this library, and for your time.
>
> [ton nom]
> [adresse du site]

---

## La même chose en français, pour que tu saches ce que tu envoies

Je me présente, je dis que Faceless One est un service payant, et que j'ai bien lu que le
code est en MIT mais que les fichiers `.md` sont en CC BY-NC — donc pas utilisables dans un
service commercial.

Je demande une licence commerciale, en expliquant exactement ce que je veux faire :
produire les vidéos sur mes serveurs, sans jamais livrer un fichier Lemo à mes utilisateurs,
et citer les auteurs.

Je pose trois questions : est-ce possible, combien, et est-ce que ça couvre les 99 styles.

Je termine en disant que tant qu'ils n'ont pas répondu, les styles ne sont pas proposés aux
utilisateurs payants. ⚠ Si cette lettre est un jour envoyée, il faudra que ce soit vrai :
c'est au worker de refuser ces formats, et ce code n'existe pas aujourd'hui.

---

## Quand la réponse arrivera

- **Accord** → garder une copie écrite de l'accord et ajouter l'attribution demandée.
- **Refus ou silence** → le canal connecté reste publiable (l'utilisateur installe le plugin
  lui-même sur sa machine). C'est seulement le rendu côté serveur qui reste fermé.
