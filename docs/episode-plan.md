# Episode plan: episodes 3 to 20

Follows episodes 1 (`for`) and 2 (`while`). Each episode only uses what earlier ones have taught.

Same format as before: 16:9, about 8 chapters (roughly 2 minutes once timed on the narration, like episodes 1 and 2)
(problem → solution → first example → variations → classic trap → challenge with `countdown: 3` → recap announcing the next one).

| # | File id | Title | Engine work first |
|---|---------|-------|-------------------|
| 3 | `3-condition-if` | La condition if en Python : apprendre à ton code à choisir | A |
| 4 | `4-input` | input() en Python : ton programme te pose des questions | B |
| 5 | `5-texte-fstrings` | Texte et f-strings en Python : écrire des messages propres | C, D |
| 6 | `6-projet-devine-le-nombre` | Projet Python débutant : devine le nombre | none after B |
| 7 | `7-listes` | Les listes en Python : ranger plusieurs valeurs | C |
| 8 | `8-fonctions` | Les fonctions en Python : écrire une fois, réutiliser partout | none |
| 9 | `9-return` | return en Python : la différence avec print | none |
| 10 | `10-dictionnaires` | Les dictionnaires en Python : retrouver une valeur par son nom | C |
| 11 | `11-try-except` | try et except en Python : ne plus planter sur une erreur | E |
| 12 | `12-projet-quiz` | Projet Python débutant : crée ton quiz | none after the others |

## Engine work (each one with TDD, before writing the episode that needs it)

- **A. Operators read aloud.** Done: `age >= 18` is read "age supérieur ou égal à 18", and `=` and `==` sound different.
- **B. `input()` support.** Done: a step lists its answers in `stdin`, and its `stdout` shows them as a terminal would.
- **C. Methods read aloud.** Done: `mot.upper()` is read "mot point upper", with the method name in English.
- **D. f-strings read aloud.** Done: `f"Salut {prenom}"` is read "f Salut accolades prenom".
- **E. New keywords.** `try` and `except` are missing from `KEYWORDS` (colouring and accent) and `DEFAULT_TERMS`.
  Done, with the methods, built-ins and exceptions of episodes 8 to 20.

## 3. La condition if (ready)

- **Hook:** « Et si ton programme devait prendre une décision ? »
- **Chapters:** le problème · `if` · `else` · comparer (`==`, `<`, `>=`) · `elif` · le piège : `=` au lieu de `==` · défi · récap
- **Challenge:** pour les nombres de 1 à 4, dire s’ils sont pairs ou impairs (introduce `%` before).

```python
for i in range(1, 5):
    if i % 2 == 0:
        print(i, "pair")
    else:
        print(i, "impair")
```
Output: `1 impair / 2 pair / 3 impair / 4 pair`

## 4. input() (ready)

- **Hook:** « Jusqu’ici, ton programme ne t’écoute pas. »
- **Chapters:** le problème · `input` · garder la réponse · le piège : la réponse est du texte (`TypeError`) · `int` · avec un `if` · défi · récap
- **Challenge:** demander deux nombres et afficher leur total (l’âge dans 10 ans sert déjà d’exemple).

```python
a = int(input("Nombre 1 ? "))
b = int(input("Nombre 2 ? "))
print("Total :", a + b)
```
Typed: `8, 5` · Output: `Nombre 1 ? 8 / Nombre 2 ? 5 / Total : 13`

## 5. Texte et f-strings (ready)

- **Hook:** « Coller du texte et des nombres, c’est vite illisible. »
- **Chapters:** le problème · coller avec `+` · les f-strings · calculer dans les accolades · `len` · `upper` · le piège : oublier le `f` · défi · récap
- **Challenge:** la table de 7 de l’épisode 1, avec une f-string.

```python
for i in range(1, 4):
    print(f"7 x {i} = {7 * i}")
```
Output: `7 x 1 = 7 / 7 x 2 = 14 / 7 x 3 = 21`

## 6. Projet : devine le nombre (ready)

- **Hook:** « Ton premier vrai jeu, en quelques lignes. »
- **Chapters:** la règle · une seule tentative · trop grand ou trop petit · rejouer avec `while` · le piège : oublier de redemander · défi · récap
- **Note:** the secret number stays fixed so that the output can be verified.
- **Challenge:** compter les essais.

```python
secret = 7
essais = 0
nombre = 0
while nombre != secret:
    nombre = int(input("Ton essai ? "))
    essais = essais + 1
print(f"Trouvé en {essais} essais")
```
Typed: `5, 7` · Output: `Ton essai ? 5 / Ton essai ? 7 / Trouvé en 2 essais`

## 7. Les listes (ready)

- **Hook:** « 30 notes, 30 variables ? Il y a mieux. »
- **Chapters:** le problème · créer une liste · lire par position · `append` · `len` et `for` · le piège : `IndexError` · défi · récap
- **Challenge:** trouver la plus grande note sans `max`.

```python
notes = [12, 17, 9]
meilleure = notes[0]
for note in notes:
    if note > meilleure:
        meilleure = note
print(meilleure)
```
Output: `17`

## 8. Les fonctions (ready)

- **Hook:** « Tu recopies encore le même bloc ? »
- **Chapters:** le problème · `def` · appeler la fonction · un paramètre · deux paramètres · le piège : appeler avant de définir (`NameError`) · défi · récap
- **Challenge:** une fonction qui affiche le début d’une table.

```python
def table(n):
    for i in range(1, 4):
        print(n, "x", i, "=", n * i)

table(9)
```
Output: `9 x 1 = 9 / 9 x 2 = 18 / 9 x 3 = 27`

## 9. return (ready)

- **Hook:** « Ta fonction affiche le résultat… mais tu ne peux rien en faire. »
- **Chapters:** le problème · `return` · réutiliser le résultat · `print` ou `return` · retourner `True` ou `False` · le piège : `None` · défi · récap
- **Challenge:** écrire `est_pair`.

```python
def est_pair(n):
    return n % 2 == 0

print(est_pair(4))
print(est_pair(7))
```
Output: `True / False`

## 10. Les dictionnaires (ready)

- **Hook:** « Le prix de la pomme, c’est la case numéro combien ? »
- **Chapters:** le problème avec deux listes · créer un dictionnaire · lire par clé · ajouter et modifier · parcourir avec `items` · le piège : `KeyError` · défi · récap
- **Challenge:** le total d’un panier.

```python
panier = {"pomme": 2, "pain": 1, "lait": 3}
total = 0
for prix in panier.values():
    total = total + prix
print(total)
```
Output: `6`

## 11. try et except (ready)

- **Hook:** « Une seule lettre tapée, et tout ton programme plante. »
- **Chapters:** le problème (`ValueError`) · `try` · `except` · redemander avec `while` · le piège : un `except` qui cache tout · défi · récap
- **Challenge:** redemander jusqu’à obtenir un nombre.

```python
while True:
    try:
        age = int(input("Ton âge ? "))
        break
    except ValueError:
        print("Un nombre, s’il te plaît")
print(age)
```
Typed: `abc, 20` · Output: `Ton âge ? abc / Un nombre, s’il te plaît / Ton âge ? 20 / 20`
`break` and `True` as a loop condition must be taught in this episode (and `break` added with work E).

## 12. Projet : le quiz (ready)

- **Hook:** « Tout ce que tu as appris, dans un seul programme. »
- **Chapters:** le résultat attendu · les questions dans un dictionnaire · poser une question · compter les points · ranger dans une fonction · le piège : majuscules et espaces (`strip`, `lower`) · défi · récap et prochain épisode
- **Challenge:** ajouter le score final.

```python
quiz = {"2 + 2 ? ": "4", "Capitale de la France ? ": "paris"}
score = 0
for question, reponse in quiz.items():
    if input(question).strip().lower() == reponse:
        score = score + 1
print(f"Score : {score}/{len(quiz)}")
```
Typed: `4, Paris` · Output: `2 + 2 ? 4 / Capitale de la France ? Paris / Score : 2/2`

## Second half: episodes 13 to 20 (ready)

The episode files hold the full script and code.

| # | File id | Topic | Trap shown | Challenge |
|---|---------|-------|------------|-----------|
| 13 | `13-listes-methodes` | `sort`, `insert`, `remove`, `pop` | `sort()` returns `None` | a podium |
| 14 | `14-tuples` | tuples and unpacking | a tuple cannot be changed | swap two variables |
| 15 | `15-texte-decouper` | `split`, `join`, slices, `replace` | `replace` leaves the text as it was | initials |
| 16 | `16-ensembles` | sets | `{}` is a dictionary | count different letters |
| 17 | `17-comprehensions` | list comprehensions | brackets forgotten | squares |
| 18 | `18-modules` | `import`, `from`, `math` | `import` forgotten | egg boxes |
| 19 | `19-fichiers` | reading and writing files | `"w"` erases the file | count lines |
| 20 | `20-projet-taches` | project: a task list | `split` cuts at spaces too | remove a finished task |

## Before marking a new episode ready

Code lives in `episodes/<id>.json` and passes `npm run verify`; timing is checked with the *voice* workflow; long
listings are checked with *inspect*; the recap announces the next episode in this table.

The playlist never ends: the last episode of this table is just the latest one.

## 21. Le hasard avec random (planned, announced at the end of episode 20)

- **Hook:** « Et si ton programme choisissait à ta place ? »
- **Chapters:** le problème : le nombre secret est toujours 7 · `import random` · `randint` · `choice` dans une liste · `shuffle` · le piège : un fichier nommé `random.py` · défi · récap
- **Challenge:** un dé à six faces, lancé trois fois.
- **Note:** outputs are random: fix them with `random.seed` in the snippets, or `npm run verify` cannot check them.

## 22. Sauvegarder des données avec json (planned, to be announced by episode 21)

- A dictionary written to a file and read back with `json.dump` and `json.load`.
