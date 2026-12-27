## Their details

shown-preferred = Lòt moun ap wè “{ $name }”, yo p ap wè non legal ou.
shown-legal = Lòt moun ap wè non legal ou.
shown-when = Yon sèvis wè yon chanjman pwochen fwa ou konekte ladan l.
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

## What others did to their details

done-lede = Sa moun ki tcheke enfòmasyon isit la fè sou pa ou yo. Se ou sèl ki ka wè lis sa a.
done-none = Pèsonn poko fè anyen sou enfòmasyon ou yo.
done-none-note = Pou fè verifye youn, mande sa bò kote li.
done-refused = Yo pa aksepte chanjman ou te mande a.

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
passkeys-preview = Sa a se yon apèsi sit la. Yon kle aksè ou ajoute isit la mache isit la sèlman.
passkeys-elsewhere = Ajoute yon lòt kote
passkeys-elsewhere-note = Kle sa yo mache sèlman sou sit kote yo te ajoute yo a, pa isit la. Retire sa ou pa rekonèt yo.
remove-passkey-title = Retire “{ $name }”?
remove-passkey-note = Ou p ap ka konekte avèk li ankò. Li ka toujou parèt sou aparèy ou, kidonk efase l la tou.
remove-passkey = Retire kle a
removing = N ap retire l…
keep-passkey = Kenbe kle a

## Connected services

services-declined = { $count ->
    [one] Ou te refize pataje yon enfòmasyon sèvis la te mande.
   *[other] Ou te refize pataje { $count } enfòmasyon sèvis la te mande.
}
remove-access = Retire aksè
remove-access-title = Retire aksè { $client }?
remove-access-note = Sèvis la p ap jwenn anyen ankò nan kont ou. Pwochen fwa w konekte sou li, l ap oblije mande w ankò.
keep-access = Kenbe aksè a
services-note = Pou w pataje yon enfòmasyon ou te refize pataje, retire aksè sèvis la epi konekte sou li ankò, oswa pataje l lè sèvis la mande w li ankò. Sa yon sèvis montre lòt moun, se nan sèvis la ou chwazi l.

## What policy decided

decisions-none = Okenn sèvis poko mande anyen.
decisions-none-note = Se règleman an ki deside sa chak sèvis ka jwenn.
decisions-note = Nou anrejistre chak desizyon, epi nou konsève yo pou moun ka kontwole yo.
read-the-policy = Li règleman an
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Règleman, vèsyon { $revision }
