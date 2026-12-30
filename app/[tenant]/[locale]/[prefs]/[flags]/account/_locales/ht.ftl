## Their details

shown-preferred = Lòt moun ap wè “{ $name }”, yo p ap wè non legal ou.
shown-legal = Lòt moun ap wè non legal ou.
shown-when = Yon sèvis wè yon chanjman yon ti tan apre ou anrejistre l, oswa pwochen fwa ou konekte ladan l.
language-note = Se nan lang sa a n ap ekri w. Sèvis ou pataje pwofil ou avèk yo ka sèvi avè l tou pou yo salye w.
mailing-address = Adrès postal
residential-address = Adrès kay
same-as-mailing = Menm ak adrès postal mwen
save-details = Anrejistre enfòmasyon yo
check-this = Tcheke sa.
saved = Li anrejistre.
locked-meanwhile = Yon moun ki tcheke enfòmasyon isit la bloke sa ou te chanje a, kidonk anyen pa anrejistre. Chwazi “{ $action }” bò kote li: sa ou te ekri a la. Apre sa, anrejistre rès la.
changed-meanwhile = Kont ou chanje apre paj sa a louvri, kidonk anyen pa anrejistre. Ou wè l jan li ye kounye a, ak sa ou te ekri a. Gade l, epi anrejistre ankò.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Poko gen anyen pou verifye
standing-waiting = Ap tann pou yo tcheke li
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Bloke. Chanjman ou an ap tann.
standing-tag = Bloke. Li sou badj ou.
standing-legal = Bloke. Ou sèvi ak non legal ou.
standing-unsaved = L ap sispann verifye lè ou anrejistre.
# Buttons.
ask-check = Mande verifye li
ask-change = Mande yon chanjman
see-change = Gade chanjman ou an
cancel-request = Anile demann nan
see-why = Gade rezon an
send-request = Voye demann nan
# Before they ask: who will see what.
ask-note = { $which ->
    [none] Moun ki tcheke enfòmasyon isit la ap wè sa a sèlman, jan li anrejistre a.
    [legal] Moun ki tcheke enfòmasyon isit la ap wè sa a sèlman, jan li anrejistre a, ak non legal ou, “{ $name }”, paske ou pa gen non ou prefere.
   *[preferred] Moun ki tcheke enfòmasyon isit la ap wè sa a sèlman, jan li anrejistre a, ak non ou sèvi avè l la, “{ $name }”.
} Yo pa wè lòt bagay sou ou. { $how ->
    [letter] Yo ka voye yon lèt ba ou.
   *[show] Yo ka mande ou montre yo yon bagay.
}
ask-note-preferred = Moun ki tcheke enfòmasyon isit la ap wè non sa a, epi l ap di si moun konnen ou sou non sa a.
change-note = Sa bloke pou li rete jan yo te tcheke li a. Sèvis yo kontinye resevwa sa ki la kounye a, jiskaske yon moun ki tcheke enfòmasyon isit la aksepte chanjman ou an. Ou ka toujou sispann pataje li.
change-note-tag = Non ki sou badj ou a bloke, pou badj la rete kòrèk. Sèvis yo kontinye resevwa l, jiskaske yon moun ki tcheke enfòmasyon isit la aksepte chanjman ou an. Ou ka toujou sispann pataje li.
change-seen = { $which ->
    [none] Moun ki tcheke enfòmasyon isit la ap wè sa ki la kounye a ak sa ou mande.
    [legal] Moun ki tcheke enfòmasyon isit la ap wè sa ki la kounye a, sa ou mande, ak non legal ou, “{ $name }”, paske ou pa gen non ou prefere.
   *[preferred] Moun ki tcheke enfòmasyon isit la ap wè sa ki la kounye a, sa ou mande, ak non ou sèvi avè l la, “{ $name }”.
}
change-empty = Kite li vid pou mande yo retire li.
request-sent = Demann nan ale.
request-canceled = Demann nan anile.
ask-stale = Sa chanje apre paj la louvri. Ou wè l jan li ye kounye a, ak sa ou te ekri a. Gade l, epi voye l ankò.
ask-unlocked = Li debloke kounye a, kidonk ou ka chanje li poukont ou. Fèmen sa a: sa ou te ekri a sou paj la, pou ou anrejistre li.

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = Sèvis yo ka sèvi avè l nan adrès paj ou ak sou yon badj. Li fèt ak non ou sèvi a, epi li chanje avè l.
username-unproven = Ou ka gen yon non itilizatè lè ou fin verifye adrès imèl ou, anwo paj sa a.
username-legal = Sa t ap montre non legal ou bay nenpòt moun ki gen adrès paj ou oswa ki wè badj ou.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = Yon moun deja sèvi ak non sa a, kidonk chwazi sa k ap fè pa w la diferan.
username-too-many = Ou te gen anpil non itilizatè deja. Tounen nan yon non ou te sèvi anvan, oswa mande moun ki tcheke enfòmasyon isit la youn.
username-not-made = Yo pa ka fè yon non itilizatè ak non sa a. Sèvi ak yon lòt non, oswa mande moun ki tcheke enfòmasyon isit la youn.
username-unavailable = Nou pa rive jwenn non itilizatè ou. Louvri paj sa a ankò pita.
username-too-many-tries = Ou eseye anpil non yon moun deja sèvi. Ou ka eseye ankò a { DATETIME($at, timeStyle: "short") }.
username-asked = Moun ki tcheke enfòmasyon isit la ap jwenn yon non itilizatè pou ou.
tag-made = Yo te fè yon badj pou ou { DATETIME($made, dateStyle: "long") }.
# In place of a username.
username-none = Poko genyen
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = Deja pran
username-not-used = Pa sèvi
username-once-saved = Lè ou anrejistre, si pèsonn pa genyen l
username-once-verified = Lè adrès la verifye, si pèsonn pa genyen l
username-waiting = Ap tann yon repons
# Buttons.
use-it = Sèvi avè l
use-another-name = Sèvi ak yon lòt non
get-username = Jwenn yon non itilizatè
use-legal-name = Sèvi ak non legal mwen
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = Yon moun deja sèvi ak non sa a, kidonk ou poko gen non itilizatè. Gade “Non itilizatè” sou paj sa a.
username-legal-now = Ak non sa a, non itilizatè ou t ap montre non legal ou, kidonk ou poko genyen l. Gade “Non itilizatè” sou paj sa a.
username-none-now = Ak non sa a, ou pa gen non itilizatè. Gade “Non itilizatè” sou paj sa a.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = Non itilizatè ou se “{ $username }”.
username-changed = Sa chanje apre paj la louvri.
# In the window that those buttons open.
username-would-be = Non itilizatè ou ta “{ $username }”.
username-taken-by = Yon moun deja sèvi ak “{ $username }”, kidonk chwazi sa k ap fè pa w la diferan.
shows-legal = Sa montre non legal ou.
shows-legal-note = Nenpòt moun ki gen adrès paj ou oswa ki wè badj ou ka li l. Sèvis ou pataje pwofil ou avè yo resevwa l, epi sa pa ka defèt.
# A question, and the ways there are.
ways = Kisa k ap fè pa w la diferan?
way-initial = Premye lèt yon dezyèm prenon
way-initial-note = Ant prenon w ak siyati w.
way-last = Plis lèt nan siyati w
way-last-note = Kantite ou vle.
way-other = Yon lòt non moun rele w
way-other-note = Yon ti non bon si moun sèvi avè l.
way-ask = Mande moun ki tcheke enfòmasyon isit la
way-ask-note = Li wè non ou sèvi a, epi li jwenn yon non itilizatè ki sanble avè l. W ap resevwa yon imèl.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = Moun ap konnen ou kòm “{ $name }”, epi non itilizatè ou ap “{ $username }”.
username-locked = Non ou prefere a bloke, kidonk mande moun ki tcheke enfòmasyon isit la.
middle-initial = Premye lèt dezyèm prenon an
last-name = Siyati, oswa yon pati ladan l
save-preferred-name = Anrejistre non an
changes-preferred = Sa chanje non ou prefere a, ke lòt moun wè.
# What is wrong with what they typed there.
initial-missing = Ekri yon lèt.
last-name-missing = Ekri yon pati nan siyati w.
other-name-missing = Ekri yon non moun rele w.
username-none-of = Yo pa ka fè yon non itilizatè ak sa. Ekri chak mo nan yon sèl alfabè.
# Variables: as above.
username-same = Sa toujou bay “{ $username }”. Ajoute youn oswa de lèt.
username-taken-too = Yon moun deja sèvi ak “{ $username }” tou. Eseye yon lòt bagay.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = Pòs ou yo
positions-note = Sèvis ki konnen ou se manm konnen pòs sa yo tou.
position-from = Depi { DATETIME($from, dateStyle: "long") }.
position-from-until = Depi { DATETIME($from, dateStyle: "long") }, jiska { DATETIME($until, dateStyle: "long") }.
position-until = Jiska { DATETIME($until, dateStyle: "long") }.
position-begins = Apati { DATETIME($from, dateStyle: "long") }.
position-begins-until = Apati { DATETIME($from, dateStyle: "long") }, jiska { DATETIME($until, dateStyle: "long") }.
position-meeting = Yo deside sa nan: { $meeting }, { DATETIME($on, dateStyle: "long") }.
position-minutes = Li pwosè vèbal la
position-by-meetings = Li chanje nan yon reyinyon.
position-by-hand = Li chanje lè moun ki ekri pòs òganizasyon w lan chanje l.

## What others did to their details

done-lede = Sa moun ki tcheke enfòmasyon isit la fè sou pa ou yo. Se ou sèl ki ka wè lis sa a.
done-none = Pèsonn poko fè anyen sou enfòmasyon ou yo.
done-none-note = Pou fè verifye youn, mande sa bò kote li.
done-refused = Yo pa aksepte chanjman ou te mande a.
# Of a username they asked for and were not given.
done-no-username = Yo pa bay okenn non itilizatè.

## Passkeys

passkey-name = Non kle aksè a
save-name = Anrejistre non an
rename = Chanje non
remove = Retire
passkey-unused = Ou ajoute l nan dat { DATETIME($added, dateStyle: "medium") }, ou poko janm sèvi avè l
passkey-used = Ou ajoute l nan dat { DATETIME($added, dateStyle: "medium") }, dènye fwa w te sèvi avè l se { DATETIME($used, dateStyle: "medium") }
passkey-synced = Senkwonize
passkey-this-device = Sou aparèy sa a sèlman
passkeys-none = Ou poko gen kle aksè.
passkeys-none-note = San yon kle aksè, w ap konekte ak yon kòd nou voye nan imèl ou.
passkeys-unsupported = Navigatè sa a pa ka kreye kle aksè.
passkey-already = Aparèy sa a deja gen yon kle aksè pou kont ou.
passkeys-preview = Sa a se yon apèsi sit la. Yon kle aksè ou ajoute isit la mache isit la sèlman.
passkeys-elsewhere = Ajoute yon lòt kote
passkeys-elsewhere-note = Kle sa yo mache sèlman sou sit kote yo te ajoute yo a, pa isit la. Retire sa ou pa rekonèt yo.
remove-passkey-title = Retire “{ $name }”?
remove-passkey-note = Ou p ap ka konekte avèk li ankò. Li ka toujou parèt sou aparèy ou, kidonk efase l la tou.
remove-passkey = Retire kle a
removing = N ap retire l…
keep-passkey = Kenbe kle a

## Signing out everywhere, under the passkeys

sign-out-everywhere = Dekonekte toupatou
sign-out-everywhere-note = N ap dekonekte w nan kont sa a sou tout aparèy. Nou mande chak sèvis pou l dekonekte w. Sa ou pataje ak chak sèvis pa chanje.
sign-out-everywhere-title = Ou vle dekonekte toupatou?
sign-out-everywhere-after = Apre sa, w ap oblije konekte ankò sou chak aparèy ak nan chak sèvis.
sign-out-everywhere-stay = Rete konekte nan kont sa a sou aparèy sa a
signing-out = N ap dekonekte w…
signed-out-elsewhere = Ou dekonekte tout lòt kote. Nou mande chak sèvis pou l dekonekte w.

## Connected services

services-declined = { $count ->
    [one] Ou te refize pataje yon enfòmasyon sèvis la te mande.
   *[other] Ou te refize pataje { $count } enfòmasyon sèvis la te mande.
}
remove-access = Retire aksè
remove-access-title = Retire aksè { $client }?
remove-access-note = Sèvis la p ap jwenn anyen ankò nan kont ou. Pwochen fwa w konekte sou li, l ap oblije mande w ankò.
remove-access-note-name = Sèvis la p ap jwenn anyen ankò nan kont ou. Pwochen fwa w konekte sou li, l ap oblije mande w ankò. Non w ap rete sou sa ou te fè ladan l.
keep-access = Kenbe aksè a
services-note = Pou w pataje yon enfòmasyon ou te refize pataje, retire aksè sèvis la epi konekte sou li ankò, oswa pataje l lè sèvis la mande w li ankò. Sa yon sèvis montre lòt moun, se nan sèvis la ou chwazi l.
written-to = Sa yo voye ba ou
written-note = Yon sèvis ka fè yo voye yon bagay ba ou. Sèvis sa a pa jwenn adrès ou; se sèlman sèvis ki livre l la ki jwenn li.
written-email = Pa imèl, dènye fwa { DATETIME($at, dateStyle: "long") }
written-mail = Nan adrès postal ou, dènye fwa { DATETIME($at, dateStyle: "long") }
written-in-person = Nan adrès kay ou, dènye fwa { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = Okenn sèvis poko mande anyen.
decisions-none-note = Se règleman an ki deside sa chak sèvis ka jwenn.
decisions-note = Nou anrejistre chak desizyon sou sa ki otorize, epi nou konsève yo pou moun ka kontwole yo.
read-the-policy = Li règleman an
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Règleman, vèsyon { $revision }
