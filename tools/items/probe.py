"""Checks which Serebii item pages answer (one per game), with the app's own User-Agent."""
import urllib.request
UA = 'pokedex-pwa-item-locations/1.0 (+https://github.com/Kadir1980/pokedex)'
def get(u):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA, 'Accept-Encoding': 'identity'}), timeout=40)
        return f'{r.status} {len(r.read())}'
    except Exception as e:
        return str(e)[:80]
for s in ['redblue', 'yellow', 'gs', 'crystal', 'rubysapphire', 'emerald', 'fireredleafgreen', 'diamondpearl', 'platinum',
          'heartgoldsoulsilver', 'blackwhite', 'black2white2', 'xy', 'omegarubyalphasapphire', 'sunmoon', 'ultrasunultramoon',
          'letsgopikachueevee', 'swordshield', 'brilliantdiamondshiningpearl', 'legendsarceus', 'scarletviolet', 'legendsz-a']:
    print(s, get(f'https://www.serebii.net/{s}/items.shtml'), flush=True)
