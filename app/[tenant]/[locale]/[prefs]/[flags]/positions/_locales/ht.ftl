# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = Ki moun ki gen chak pòs. Lòt sèvis òganizasyon w lan suiv lis sa a.
by-hand = Se ou ki kenbe lis sa a alamen.
by-hand-until = Lè gen yon eleksyon ki fèt nan Meetings, pòs eli yo ap chanje la sèlman.
by-meetings = Pòs eli yo chanje nan yon reyinyon. Se ou ki kenbe rès lis la alamen.
meetings-link = Ale nan Meetings
may-until = Ou ka toujou chanje pòs yo jiska { DATETIME($on, dateStyle: "long") }, lè { $person } kòmanse.
only-give = Kounye a dokiman òganizasyon w lan kite lis sa a pou yon lòt moun. Toujou bezwen yon moun pou: { $positions }. Se ou ki t ap kenbe lis la jiska prezan, kidonk ou ka bay yon lòt manm sa. Se tout sa ou ka chanje isit la, e se sèlman jiskaske moun sa a kòmanse.
usual = Dokiman òganizasyon w lan pa di ki pòs ki genyen, kidonk men sa yo jwenn pi souvan.
officers = Dirijan
board = Konsèy administrasyon
executive = Komite egzekitif
others = Lòt pòs
row-give = Bay pòs sa a
row-change = Chanje
row-see = Gade

## About one position

vacant = Pèsonn pa gen pòs sa a.
held = { $person }
held-from = { $person }, depi { DATETIME($from, dateStyle: "medium") }
held-until = { $person }, jiska { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }, depi { DATETIME($from, dateStyle: "medium") }, jiska { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }, apati { DATETIME($from, dateStyle: "medium") }
held-begins-until = { $person }, apati { DATETIME($from, dateStyle: "medium") }, jiska { DATETIME($until, dateStyle: "medium") }
from = Depi { DATETIME($from, dateStyle: "long") }
from-until = Depi { DATETIME($from, dateStyle: "long") }, jiska { DATETIME($until, dateStyle: "long") }
until = Jiska { DATETIME($until, dateStyle: "long") }
begins = Apati { DATETIME($from, dateStyle: "long") }
begins-until = Apati { DATETIME($from, dateStyle: "long") }, jiska { DATETIME($until, dateStyle: "long") }
from-unknown = Yo pa konnen depi kilè.
somebody = Yon moun ki pa gen non isit la
waiting-count = { $count ->
   *[other] { $count } moun poko kreye kont yo
}
elected = Pa eleksyon
gone = Pa nan dokiman w yo ankò
term = { $years ->
   *[other] { $years } an alafwa
}
seats = { $seats ->
   *[other] { $seats } plas
}

## One that is not listed

another = Yon lòt pòs
another-note = Pou youn ki pa nan lis la. Yon òganizasyon ka gen nenpòt pòs li vle, tankou moun ki okipe depo zouti a.
another-name = Kijan yo rele l
another-open = Kontinye

## Nothing to see

not-yours-title = Se yon lòt moun ki ekri pòs yo
not-yours-note = Pwòp pòs pa w yo nan enfòmasyon w. Se dokiman òganizasyon w lan ki deside ki moun ki ka ekri pòs yo.
prove-first = Fòk ou konfime adrès imèl ou anvan ou ka wè oswa chanje ki moun ki gen chak pòs. Se apre sa n ap konnen si ou gen dwa fè l.
none-such = Pa gen pòs konsa.
unknown-title = Nou pa t ka konnen sa ou gen dwa chanje
unknown-note = Yon sèvis ki nesesè pou sa pa reponn. Eseye ankò pita.
