# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = Ou menm

## The page of one position

trail = Kote paj sa a ye
trail-more = Lòt nivo
holders = Ki moun ki genyen l
elected-elsewhere = Sa a se yon pòs eli, kidonk li chanje nan yon reyinyon, pa isit la.
gone = Dokiman òganizasyon w lan pa gen pòs sa a ankò.
gone-end = Si yon moun toujou genyen l, ou ka fini sa isit la.
not-yours = Se yon lòt moun ki ekri ki moun ki gen pòs sa a.
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }.
minutes = Li pwosè vèbal la
decided-since = Yo eli yon moun pou pòs sa a tou: { $meeting }, { DATETIME($on, dateStyle: "long") }.
end = Fini l…
waits = Moun nan ap gen pòs la lè l kreye yon kont ak adrès sa a.
stop-waiting = Reprann li…

## Giving it to somebody

give = Bay pòs sa a
give-more = Bay yon lòt moun li
seats-taken = { $seats ->
   *[other] Pa gen plas lib ({ $seats } antou), kidonk moun ou ba li a pran plas yon moun ki genyen l kounye a.
}
member = Manm
member-note = Yon pati nan non yo rele moun nan, oswa non itilizatè li.
find = Chèche manm
find-again = Chèche yon lòt moun
found = { $count ->
   *[other] { $count } moun jwenn
}
found-more = Gen lòt ankò. Ekri plis nan non an pou jwenn yo.
found-none = Pèsonn ki rele konsa pa jwenn. Se sèlman yon manm ki an règ ki ka resevwa yon pòs.
choose = Chwazi
give-to = { $position }: { $person }
place = Ki moun ki genyen l kounye a
in-place = Nan plas { $person }, manda l fini
in-place-to-come = Nan plas { $person }, manda l poko kòmanse
as-well = Ansanm ak { $person }
as-well-all = Ansanm ak tout moun ki genyen l kounye a
first-day = Premye jou
first-day-note = Kite l vid pou jodi a.
first-day-note-place = Si yo pran plas yon moun, moun sa a gen pòs la jis lè sa a.
term-ends = Fen manda a
term-ends-note = Kite l vid si pa gen jou ki fikse. Pòs la kontinye apre jou sa a, jiskaske yo fini l isit la.
term-said = { $years ->
   *[other] Dokiman nou yo di: { $years } an.
}
give-now = Bay pòs la

## The question before something ends

end-trail = Fini
end-title = Èske { $person } pa gen pòs sa a ankò: { $position }?
end-lede = Li fini jodi a. Sa rete ekri ke moun nan te genyen l, ak jiska kilè.
end-own = Se pwòp pòs pa w. Apre sa, ou ka pa kapab ekri ki moun ki gen ki pòs ankò.
end-how = Kijan li fini?
end-term-over = Manda a fini
end-resigned = Moun nan demisyone
end-removed = Yo revoke moun nan
keep = Tounen san w pa fini l
stop-title = { $position }: reprann pòs la nan men { $email }?
stop-lede = Moun ki kreye yon kont ak adrès sa a p ap gen pòs la.
stop-now = Reprann li
stop-keep = Tounen san w pa reprann li
withdraw-title = { $position }: reprann pòs la nan men { $person }?
withdraw-lede = Moun nan te gen pou l gen pòs la apati { DATETIME($from, dateStyle: "long") }, epi li p ap janm genyen l. Sa rete ekri ke yo te ba li l.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = Istorik
history-none = Poko gen anyen ki ekri.
was-elected = Yo eli { $person }
was-filled = Yon reyinyon bay { $person } pòs la
was-given = { $person } resevwa pòs la
was-founding = { $person } te genyen l lè rejis sa a kòmanse
was-over = Manda { $person } fini
was-resigned = { $person } demisyone
was-removed = Yo revoke { $person }
was-never = { $person } pa t janm kòmanse
taken-back = Sa pa t janm rive: yo korije pwosè vèbal la.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = Depi anvan rejis sa a kòmanse
written-by = Se { $name } ki ekri sa, { DATETIME($at, dateStyle: "medium") }
written = Sa ekri { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = Moun nan gen pòs la.
told-given-later = Sa ekri. Moun nan gen pòs la apati premye jou l.
told-handed = Pòs la pase nan lòt men, epi toude manda yo ekri.
told-handed-later = Sa ekri. Pòs la ap pase nan lòt men premye jou sa a, epi anyen pa chanje anvan sa.
told-ended = Li fini, epi sa ekri.
told-withdrawn = Yo reprann li. Moun nan p ap kòmanse.
told-stopped = Yo reprann li. Kreye yon kont ak adrès sa a pa bay pèsonn li ankò.
nothing-changed = Anyen pa chanje.
why-changed = Yon lòt moun chanje sa pandan paj la te louvri. Men jan li ye kounye a.
why-elected = Sa a se yon pòs eli, kidonk li chanje nan yon reyinyon.
why-holds = Moun nan gen pòs la deja. Pou yon nouvo manda, ba li l nan plas sa l genyen an.
why-seats = Tout plas yo pran jou sa a.
why-not-member = Se sèlman yon manm ki an règ ki ka resevwa yon pòs, epi moun sa a pa an règ kounye a.
why-not-themselves = Ou pa ka bay tèt ou pòs sa a: moun ki genyen l lan ap kenbe lis sa a apati lè sa a. Chwazi yon lòt manm.
why-over = Li te gentan fini.
why-last = Apre sa, pèsonn pa t ap ka ekri ki moun ki gen ki pòs. Bay yon lòt moun yon pòs ki pèmèt sa anvan.
why-until = Fen manda a vin anvan premye jou a.
why-before = Premye jou a vin anvan premye jou moun ki gen pòs la jis lè sa a.
why-too-long = Non pòs la twò long. Li ka gen { $most } lèt pou pi plis.
why-another = Yon lòt pòs deja rele konsa.
why-several = Gen plis pase yon pòs ki rele konsa. Chwazi l nan lis pòs yo.
all-positions = Tout pòs yo
why-missing = Gen yon bagay ki rete vid, oswa ki pa yon dat. Eseye ankò.
why-refused = Se yon lòt moun ki ekri sa.
why-documents = Dokiman òganizasyon w lan poko rive soti nan sèvis ki kenbe yo a. Eseye ankò pita.
why-signed-out = Ou te dekonekte. Konekte, epi eseye ankò.
