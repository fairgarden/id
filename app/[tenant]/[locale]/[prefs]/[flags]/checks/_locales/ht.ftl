# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = Sa moun mande pou tcheke, pi ansyen yo an premye. Ou wè sa yon enfòmasyon di lè ou louvri li.
queue-none = Pa gen anyen k ap tann.
queue-none-note = Nouvo demann yo ap parèt isit la.
# Variables:
#   $at (Date) - When they asked.
asked-at = Mande { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = chanjman yon enfòmasyon ki bloke
# In place of the name of somebody who has given none.
nameless = Yon moun san non
unknown-title = Nou pa ka verifye sa kounye a.
unknown-note = Nou pa t ka konnen si ou gen dwa tcheke enfòmasyon isit la. Eseye ankò pita.
not-yours = Se yon lòt moun ki fè sa isit la.
gone = Pa gen anyen pou tcheke isit la. Petèt yo anile demann nan.
show-more = Montre plis (rete { $count })

## One detail

request-title = Tcheke yon enfòmasyon
answer = Kisa ou jwenn?
answer-right = Li kòrèk
# Of a change that somebody asks for.
answer-accept = Chanjman an kòrèk
answer-wrong = Li pa kòrèk, epi mwen konnen sa ki kòrèk
answer-none = Mwen pa t ka tcheke li
# Of a preferred name, which only the person themselves chooses.
answer-known = Moun konnen li sou non sa a
answer-other = Li bezwen yon lòt non
how = Kijan ou te tcheke li?
how-letter = Yon lèt rive jwenn li, epi li di yon mo ki te ladan l
how-official-mail = Yon bagay ofisyèl rive jwenn li la
how-document = Yon lisans chofè oswa yon lòt pyès idantite
how-document-address = Yon lisans chofè oswa yon lòt pyès idantite ak adrès sa a
how-voided-check = Yon chèk anile
how-payment = Non ki sou yon peman li voye
how-in-use = Moun isit la rele l konsa
how-in-person = Li di m sa an pèsòn
how-other = Yon lòt jan
how-other-said = Ki jan?
how-other-note = An de twa mo. Moun nan ap li sa nan kont li. Pa mete sa yon dokiman di, ni nimewo li.
how-other-missing = Ekri kijan ou te tcheke li.
correction-same = Se sa ki la deja. Si li kòrèk, chwazi “{ $answer }”.
correction-asked = Se sa moun nan mande. Si li kòrèk, chwazi “{ $answer }”.
correction-kept = Se sa ki la deja. Pou kite l konsa, chwazi “{ $answer }” epi ekri rezon an.
reason = Rezon
reason-note = Moun nan ap li sa nan kont li.
reason-missing = Ekri rezon an.
lock = Bloke li
lock-note = Moun nan pa ka chanje li poukont li ankò. Li mande yon chanjman, epi yon moun aksepte li.
save-answer = Anrejistre repons lan
seen-by = Moun nan ap wè non ou, “{ $name }”, bò kote sa ou fè a.
told = Li anrejistre. Y ap voye yon imèl bay moun nan pou di l sa.
changed = Sa chanje apre ou te louvri li, kidonk anyen pa anrejistre. Ou wè l jan li ye kounye a. Gade l, epi reponn ankò. Sa ou te ekri a toujou la.
answered-title = Yo te reponn sa deja.
answered-note = Sa ou te mete isit la pa anrejistre.
came-accepted = Yo aksepte chanjman an.
came-refused = Yo pa aksepte chanjman an.
came-nothing = Yo pa t ka tcheke li.
were-told = Yo voye yon imèl bay moun nan. Nan kont li, li ka li sa a, ak ki moun ki fè li.
# Buttons.
lock-now = Bloke li
unlock-now = Debloke li
make-tag = Fè badj li
too-many-picked = Ou chwazi { $count } moun deja. Enprime badj pa yo anvan, epi fè sa a apre.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = Non li bay “{ $username }”, ki deja pran.
username-none-made = Yo pa ka fè yon non itilizatè ak non li.
answer-username = Èske gen youn li ka genyen?
answer-given = Li ka gen sa a
given-username = Non itilizatè
given-note = Rete toupre non li. Lèt ak tirè sèlman, san chif.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = L ap “{ $username }”.
given-missing = Ekri l ak lèt ak tirè, nan yon sèl alfabè, san chif.
given-taken = “{ $username }” deja pran. Eseye yon lòt.
given-unavailable = Pèsonn pa ka resevwa non itilizatè kounye a. Eseye ankò pita.

## Putting something right with nobody having asked

person-lede = Pou moun ki pa sèvi ak òdinatè. Antre adrès imèl yo an antye.
open-record = Louvri dosye a
person-none = Pa gen kont ak adrès sa a, oswa pa gen anyen ladan l ou ka korije.
put-right = Korije li

locked-lede = Moun ka chanje sa yo sèlman si yo mande. Debloke youn, epi moun nan ka chanje li poukont li ankò.
locked-none = Pa gen anyen ki bloke.
locked-none-note = Sa ou gen dwa debloke ap parèt isit la lè li bloke.
unlock-title = Debloke enfòmasyon sa a?
unlock-note = Moun nan ka chanje li poukont li ankò, epi y ap voye yon imèl ba li.
unlocked-already = Li te debloke deja.
locked-again = Li toujou bloke: yo te debloke l epi bloke l ankò apre paj sa a te louvri. Pou debloke l kanmenm, chwazi “{ $action }” ankò.
