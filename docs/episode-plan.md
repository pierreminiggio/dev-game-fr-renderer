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

## Episodes 21 to 50 (ready)

The projects are 23, 27, 31, 35, 40, 45 and 50.

| # | File id | Title |
|---|---|---|
| 21 | `21-hasard` | Le hasard en Python avec random |
| 22 | `22-json` | Sauvegarder des données en Python avec json |
| 23 | `23-projet-mots-de-passe` | Projet Python : un générateur de mots de passe |
| 24 | `24-listes-de-dictionnaires` | Listes de dictionnaires en Python |
| 25 | `25-enumerate` | enumerate en Python : numéroter une liste |
| 26 | `26-zip` | zip en Python : deux listes à la fois |
| 27 | `27-projet-contacts` | Projet Python : un carnet de contacts |
| 28 | `28-trier-avec-key` | Trier en Python avec key et lambda |
| 29 | `29-valeurs-par-defaut` | Paramètres par défaut et nommés en Python |
| 30 | `30-args` | args et kwargs en Python |
| 31 | `31-projet-depenses` | Projet Python : suivre ses dépenses |
| 32 | `32-csv` | Lire et écrire des fichiers CSV en Python |
| 33 | `33-dates` | Les dates en Python avec datetime |
| 34 | `34-chercher-dans-un-texte` | Chercher dans un texte en Python |
| 35 | `35-projet-page-web` | Projet Python : créer sa page web |
| 36 | `36-classes` | Les classes en Python pour débutants |
| 37 | `37-methodes` | Les méthodes de classe en Python |
| 38 | `38-heritage` | L’héritage en Python |
| 39 | `39-afficher-un-objet` | Afficher un objet en Python avec __str__ |
| 40 | `40-projet-bibliotheque` | Projet Python : gérer sa bibliothèque |
| 41 | `41-generateurs` | Les générateurs Python avec yield |
| 42 | `42-decorateurs` | Les décorateurs en Python |
| 43 | `43-raise` | raise : déclencher des erreurs en Python |
| 44 | `44-pathlib` | Fichiers et dossiers avec pathlib |
| 45 | `45-projet-rangeur` | Projet Python : ranger ses fichiers automatiquement |
| 46 | `46-expressions-regulieres` | Les expressions régulières en Python |
| 47 | `47-tests` | Tester son code Python avec assert |
| 48 | `48-counter` | Compter en Python avec Counter |
| 49 | `49-any-all` | any et all en Python |
| 50 | `50-projet-analyseur` | Projet Python : analyser un texte et créer un rapport |

## 51. Une base de données avec sqlite3 (planned, announced at the end of episode 50)

- **Hook:** « Un fichier, et ton programme a une vraie base de données. »
- **Chapters:** le problème : chercher dans un gros fichier JSON · `connect` · créer une table · insérer avec `?` · `SELECT` · le piège : oublier `commit` · défi · récap
- **To decide before writing it:** the topic of episode 52, which its outro must name.

The playlist never ends: the last episode of this table is just the latest one.
