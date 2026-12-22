import json, sys
core=json.load(open('/home/claude/pokedex/data/core.json'))
MON={m[0]:m for m in core['mon']}; SP={s[0]:s for s in core['species']}
def total(g,n):
  if n<=1: return 0
  if g==3: return 4*n**3//5
  if g==2: return n**3
  if g==4: return int(1.2*n**3-15*n*n+100*n-140)
  if g==1: return 5*n**3//4
  if g==5:
    if n<50: return n**3*(100-n)//50
    if n<68: return n**3*(150-n)//100
    if n<98: return n**3*((1911-10*n)//3)//500
    return n**3*(160-n)//100
  if g==6:
    if n<15: return n**3*((n+1)//3+24)//50
    if n<36: return n**3*(n+14)//50
    return n**3*(n//2+32)//50
def lvl(g,e):
  n=1
  while n<100 and total(g,n+1)<=e: n+=1
  return n
def gain(b,L,Lp,trainer): return int((b*L/5)*((2*L+10)/(L+Lp+10))**2.5+1)*(1.5 if trainer else 1)
game=sys.argv[1]; mult=float(sys.argv[2])
d=json.load(open(f'/home/claude/pokedex/data/game-{game}.json')); pr=d['prog']; s=pr['s'][0]
boss={b['id']:b for b in d['boss']}
gyms=[i for i,x in enumerate(s) if boss.get(x,{}).get('c')=='gym'][:8]
starters={'frlg':4,'pt':390,'sv':909,'hgss':155,'oras':255,'b2w2':498,'xy':653,'swsh':813}
st=starters[game]; g=SP[MON[st][1]][8]; e=total(g,5); prev=-1
for k,gi in enumerate(gyms):
  areas=[i for i,a in enumerate(pr['a']) if a and prev< min(x for x in a if x>=0) <=gi] if True else []
  B=boss[s[gi]]; bmax=max(p[1] for p in B['p'])
  OK={1,2,8,9,10,14,15,16,17,38,44,56,57,63,64,65,66,900}
  enc=[r for r in d['enc'] if r[2] in areas and r[3] in OK and r[5] is not None and r[5]<=bmax]
  if not enc: enc=last
  last=enc
  avg=sum((r[4]+r[5])/2 for r in enc)/len(enc); mx=max(r[5] for r in enc)
  bavg=sum(MON[r[0]][9] for r in enc)/len(enc)
  L=lvl(g,e)
  for _ in range(2): e+=mult*gain(bavg,avg,lvl(g,e),False)
  for _ in range(2): e+=mult*gain(bavg,mx+1,lvl(g,e),True)
  elites=[boss[x] for x in s[prev+1:gi] if x in boss and boss[x]['c'] in ('rival','evil')]
  for el in elites[:1]:
    for p in el['p']: e+=mult*gain(MON[p[0]][9],p[1],lvl(g,e),True)
  B=boss[s[gi]]; blv=[p[1] for p in B['p']]
  print(f"floor {k+1}: wild ~{avg:.0f} (max {mx}), you Lv {L}->{lvl(g,e)} vs {B['n']} {min(blv)}-{max(blv)}")
  for p in B['p']: e+=mult*gain(MON[p[0]][9],p[1],lvl(g,e),True)
  prev=gi
e4=[boss[x] for x in s if boss.get(x,{}).get('c') in ('e4','champ')]
print('league: you', lvl(g,e), 'vs', [max(p[1] for p in b['p']) for b in e4])
