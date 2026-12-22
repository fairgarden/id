policy-none = Ce règlement n’existe pas.
policy-builtin-lede = Les règles qui disent qui peut voir et modifier quoi ici, et ce que chaque service peut vous demander.
policy-lede = Les règles fixées par { $organization } pour ses services : qui peut voir et modifier quoi, et ce que chaque service peut vous demander.
policy-unnamed-lede = Les règles fixées par l’organisation pour ses services : qui peut voir et modifier quoi, et ce que chaque service peut vous demander.
policy-builtin-note = Aucune organisation n’a établi de règlement ici. Ce sont donc les règles du service qui s’appliquent.
policy-recorded = Chaque décision est enregistrée. Celles qui vous concernent sont dans votre compte, avec le résultat de chacune.

## When the rules are not the ones in force

refused = Ce règlement n’est pas en vigueur.
refused-detail = Tant que l’organisation ne l’a pas signé, rien de ce qui demande une décision n’est possible.
unavailable = Impossible de lire le règlement.
unavailable-detail = En attendant, rien de ce qui demande une décision n’est possible. Réessayez dans quelques minutes.
undisclosed = Les règles sont conservées ailleurs.
undisclosed-detail = Un autre serveur prend ces décisions, et il ne dit pas quelles sont ses règles.
past-revision = Version { $revision }
past-revision-since = Ce service l’a utilisée pour la première fois le { DATETIME($since, dateStyle: "long") }.
read-current = Lire le règlement en vigueur

## Where the rules came from

revision = Version
built-from = Créé à partir de
built-from-commit = la modification { $commit }
signed = Signé
signed-with = Avec la clé { $id }
kept-at = Conservé à cette adresse
download-policy = Télécharger pour Open Policy Agent
withheld = L’organisation garde pour elle une partie de ses règles, comme ses accords avec d’autres organisations. Cette partie n’apparaît pas ici.

## The rules themselves

read-source = Lire { $path }
hide-source = Masquer { $path }
layer-organization = De l’organisation
layer-from = Source : { $name }
settings = Réglages
read-settings = Lire les réglages utilisés par les règles
hide-settings = Masquer les réglages
