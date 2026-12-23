import json
m=json.load(open('projets/dernier-arrive-maire/mots.json',encoding='utf8')); m=m if isinstance(m,list) else m['mots']
J={'maire','court','retard','loi','vide','midi','premier','dernier'}
mots=[[('Papi' if w['m']=='Papy' else w['m']),float(w['a']),float(w['b'])]+([1] if w['m'].lower().strip('.,!') in J else []) for w in m]
P={'lea':dict(nom='Léa',peau='#ffdcb8',cheveux='#8a3a1a',coiffure='couettes',haut='#ffb21e',tenue='salopette',haut2='#2f6fe8',bas='#1d3a94',taille=.85),
'boulangere':dict(nom='La boulangère',peau='#8f5530',cheveux='#17110f',coiffure='chignon',haut='#e02a35',tenue='tablier',chapeau='toque'),
'policier':dict(nom='Le policier',peau='#e8b184',cheveux='#2a1a14',coiffure='court',haut='#22408f',tenue='police',chapeau='kepi',moustache=True),
'marcel':dict(nom='Papi Marcel',peau='#ffd9b0',cheveux='#cfd6e2',coiffure='chauve',haut='#1fa046',tenue='carreaux',moustache=True,lunettes=True),
'prof':dict(nom='Le maître',peau='#7a4526',cheveux='#17110f',coiffure='afro',haut='#8a3fd0',tenue='costume',cravate='#ffd21f',lunettes=True)}
b=lambda t,a=.2,**k:dict(style='bulle',t=t,a=a,**k)
plans=[
dict(t=0,decor='entree',cadre='decor',sujet='marcel',action='court',expression='peur',enseigne='BIENVENUE'),
dict(t=1.5,decor='mairie',cadre='moyen',objet=dict(type='panneau',texte='MAIRE ?'),sujet='policier',action='porte',expression='gene'),
dict(t=2.66,decor='place',cadre='foule',sujet='policier',foule='peur',incrust=[b('NON !',.3)]),
dict(t=4.3,decor='rue',cadre='large',sujet='marcel',action='court',expression='peur',autres=[dict(qui='boulangere',action='court',expression='peur'),dict(qui='policier',action='court',expression='peur')]),
dict(t=6.1,decor='rue',cadre='moyen',sujet='boulangere',action='court',expression='peur',objet=None),
dict(t=7.32,decor='place',cadre='contre_plongee',sujet='policier',action='court',expression='colere'),
dict(t=8.46,decor='parc',cadre='moyen',sujet='marcel',action='court',expression='pleure',incrust=[b('Attendez !',.3)]),
dict(t=9.86,decor='maison',cadre='gros',sujet='lea',action='salut',expression='sourire',parle=True,incrust=[dict(style='nom',t='Léa',sous='toujours en retard',a=.35)]),
dict(t=12.56,decor='classe',cadre='duo',sujet='lea',action='repos',expression='gene',autres=[dict(qui='prof',action='croise',expression='colere')],incrust=[b('ENCORE ?',.3,qui='prof')]),
dict(t=13.82,decor='interieur',cadre='objet',sujet='lea',action='montre',expression='surprise',objet=dict(type='gateau'),autres=[dict(qui='marcel',action='dort',expression='dort')]),
dict(t=15.6,decor='interieur',cadre='visage',sujet='lea',action='dort',expression='dort',ambiance='jour',incrust=[b('Zzz',.1)]),
dict(t=16.8,decor='interieur',cadre='gros',sujet='lea',action='saute',expression='surprise',incrust=[dict(style='onomat',t='MIDI !',a=.35)]),
dict(t=17.82,decor='place',cadre='plongee',sujet='lea',action='marche',expression='gene',foule='serieuse'),
dict(t=18.84,decor='place',cadre='foule',sujet='lea',foule='choquee'),
dict(t=19.84,decor='place',cadre='foule',sujet='lea',foule='applaudit'),
dict(t=21.14,decor='estrade',cadre='large',sujet='lea',action='repos',expression='retient',foule='applaudit',enseigne='VIVE LÉA',incrust=[dict(style='nom',t='Madame la maire',a=.3)]),
dict(t=22.62,decor='bureau',cadre='large',sujet='lea',expression='serieux',action='reflechit'),
dict(t=23.66,decor='bureau',cadre='gros',sujet='lea',expression='fier',action='parle',incrust=[dict(style='tampon',t='LOI N°1',a=.4)]),
dict(t=25.36,decor='estrade',cadre='moyen',sujet='lea',action='montre',expression='fier',parle=True,enseigne='VIVE LÉA'),
dict(t=26.82,decor='place',cadre='groupe',sujet='policier',action='tremble',expression='peur',foule='choquee',incrust=[b('OH NON',.25)]),
dict(t=28.04,decor='place',cadre='decor',foule='vide'),
dict(t=30.08,decor='rue',cadre='epaule',sujet='boulangere',action='croise',expression='gene',autres=[dict(qui='policier',action='repos')],incrust=[b('Après toi !',.25)]),
dict(t=31.38,decor='rue',cadre='travelling',sujet='marcel',action='dort',expression='dort',foule='dort',ambiance='soir'),
dict(t=33.94,decor='mairie',cadre='zoom',sujet='lea',action='croise',expression='fier',parle=True),
dict(t=35.5,decor='mairie',cadre='visage',sujet='lea',expression='joie',incrust=[b('À L\'HEURE',.15)]),
]
plans=[{k:v for k,v in p.items() if v is not None} for p in plans]
json.dump(dict(largeur=1080,hauteur=1920,duree=37.2,musique='espoir',personnages=P,plans=plans,mots=mots),open('projets/dernier-arrive-maire/plan.json','w',encoding='utf8'),ensure_ascii=False)
print('caractères du plan :',len(json.dumps(dict(p=P,l=plans),ensure_ascii=False,separators=(',',':'))))
