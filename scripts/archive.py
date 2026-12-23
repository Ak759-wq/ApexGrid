"""Build the lightweight F1DB archive. Python 3, PyYAML."""
import csv, json, pathlib, zipfile, collections, yaml, re
from urllib.request import urlretrieve
from io import TextIOWrapper
from pathlib import Path

VER='2026.23.0'
SHA='93ccdefe40fa5e77d3579d5a1f5535a5dbf080e2'
if not Path('db.zip').exists(): urlretrieve(f'https://github.com/f1db/f1db/releases/download/v{VER}/f1db-csv.zip','db.zip')
if not Path('latest.zip').exists(): urlretrieve(f'https://codeload.github.com/f1db/f1db/zip/{SHA}','latest.zip')
raw=zipfile.ZipFile('db.zip')
src=zipfile.ZipFile('latest.zip')
prefix=src.namelist()[0]+'src/'
assert src.comment.decode()==SHA
dest=Path('data')
(dest/'tracks').mkdir(parents=True,exist_ok=True)
def y(path):
 return yaml.load(src.read(prefix+'data/'+path+'.yml'), Loader=yaml.BaseLoader)
def table(name):
 return csv.DictReader(TextIOWrapper(raw.open('f1db-'+name+'.csv'),encoding='utf8'))
def index(name): return {d['id']:d for d in table(name)}
def num(v): return int(v) if v and v.isdigit() else float(v) if v else None
def time(v): return v+':00' if v else None
countries={r['id']:r['alpha2Code'].lower() for r in table('countries')}
gps=index('grands-prix')
circuits={r['id']:dict(id=r['id'],name=r['fullName'],short=r['name'],country=countries[r['countryId']],place=r['placeName'],length=num(r['length']),turns=num(r['turns']),lat=num(r['latitude']),lon=num(r['longitude']),races=num(r['totalRacesHeld']),type=r['type'],direction=r['direction']) for r in table('circuits')}
for r in table('circuits-layouts'):
 if r['effective']=='true': circuits[r['circuitId']]['layout']=r['id']
 svg=src.read(prefix+'assets/circuits/white/'+r['id']+'.svg').decode()
 assert '<path' in svg and not re.search(r'<(?:script|foreignObject|image|use)\b',svg,re.I)
 svg=svg.replace('width="500" height="500"','viewBox="0 0 500 500"').replace('stroke-width: 20;', 'stroke-width: 12;')
 (dest/'tracks'/(r['id']+'.svg')).write_text(svg)
def stats(r):
 return {k:num(r['total'+src]) for k,src in [('wins','RaceWins'),('starts','RaceStarts'),('podiums','Podiums'),('poles','PolePositions'),('fastest','FastestLaps'),('points','Points')]}
def person(r):
 return dict(id=r['id'],name=r['name'],fullName=r['fullName'],country=countries[r.get('nationalityCountryId') or r['countryId']],titles=num(r['totalChampionshipWins']),best=num(r['bestChampionshipPosition']),**stats(r))
drivers={r['id']:dict(**person(r),number=num(r['permanentNumber']),code=r['abbreviation'],birth=r['dateOfBirth'],death=r['dateOfDeath'] or None,place=r['placeOfBirth'],surname=r['lastName'],birthCountry=countries.get(r['countryOfBirthCountryId'])) for r in table('drivers') if int(r['totalRaceEntries'])}
teams={r['id']:person(r) for r in table('constructors') if int(r['totalRaceEntries'])}
seasons={yr:dict(drivers=[],teams=[],races=[]) for yr in range(1950,2028)}
races={}
def race(r):
 year=int(r.get('year',2027))
 circuit=circuits[r['circuitId']]
 gp=gps[r['grandPrixId']]
 sessions=[]
 for k,label in [('freePractice1','Practice 1'),('freePractice2','Practice 2'),('freePractice3','Practice 3'),('freePractice4','Practice 4'),('qualifying1','Qualifying 1'),('qualifying2','Qualifying 2'),('sprintQualifying','Sprint Qualifying'),('sprintRace','Sprint'),('qualifying','Qualifying')]:
  if r.get(k+'Date'): sessions.append(dict(name=label,date=r[k+'Date'],time=time(r.get(k+'Time'))))
 sessions.sort(key=lambda s:(s['date'],s['time'] or ''))
 sessions.append(dict(name='Race',date=r['date'],time=time(r.get('time'))))
 x=dict(year=year,round=int(r['round']),name=gp['fullName'],code=gp['abbreviation'],country=circuit['country'],circuit=circuit['id'],layout=r['circuitLayoutId'],date=r['date'],time=time(r.get('time')),laps=num(r['laps']),turns=num(r['turns']),length=num(r['courseLength']),distance=num(r['distance']),sessions=sessions,results=[],fastest=None,qualifying=None)
 if r.get('sprintRaceDate'): x['sprint']=[]
 seasons[year]['races'].append(x)
 races[r['id']]=x
for r in table('races'): race(r)
for f in sorted(src.namelist()):
 if '/seasons/2027/races/' in f and f.endswith('/race.yml'): race(y(f[len(prefix+'data/'):-4]))
lastteam={}
teamstats=collections.defaultdict(lambda:collections.Counter())
for racekind,field in [('race','results'),('sprint-race','sprint')]:
 for r in table('races-'+racekind+'-results'):
  rr=races[r['raceId']]
  driver=r['driverId'];team=r['constructorId'];yr=rr['year'];pos=num(r['positionNumber'])
  assert team in teams and driver in drivers
  if racekind=='race':
   lastteam[yr,driver]=(team,num(r['driverNumber']))
   drivers[driver]['team']=team
   metrics=teamstats[yr,team,r['engineManufacturerId']]
   metrics['wins']+=int(pos==1)
   metrics['podiums']+=int(pos in (1,2,3))
   metrics['poles']+=int(r['polePosition']=='true')
   metrics['fastest']+=int(r['fastestLap']=='true')
   if r['positionText'] not in ('DNS','DNQ','DNPQ','DNP','EX'): metrics[r['raceId']]=1
  rr.setdefault(field,[]).append([driver,team,pos,num(r['points']) or 0,num(r['gridPositionNumber']),r['gap'] or r['time'] or None,'Finished' if pos else r['positionText'],num(r['laps']),num(r['qualificationPositionNumber']),num(r['pitStops']),r['reasonRetired'] or None])
for key,tab,fields in [('fastest','fastest-laps',['time']),('qualifying','qualifying-results',['time','q1','q2','q3'])]:
 for r in table('races-'+tab):
  rr=races[r['raceId']]
  for field in fields:
   ms=num(r[field+'Millis'])
   if ms and (not rr[key] or rr[key]['ms']>ms): rr[key]=dict(driver=r['driverId'],time=r[field],ms=ms)
chassis=index('chassis'); engines=index('engines')
cars=collections.defaultdict(list); motors=collections.defaultdict(list)
for kind,values,k,coll,attr in [('chassis',chassis,'chassisId',cars,'name'),('engines',engines,'engineId',motors,'fullName')]:
 for r in table('seasons-entrants-'+kind):
  key=(int(r['year']),r['constructorId'],r['engineManufacturerId'])
  if r[k]: coll[key].append(values[r[k]][attr])
def specs(yr,t,e):
 def vals(d):
  entries=d[yr,t,e] if e else [v for (year,team,eng),ls in d.items() if year==yr and team==t for v in ls]
  return ' / '.join(dict.fromkeys(entries)) or None
 return dict(car=vals(cars),engine=vals(motors),supplier=e)
for srcname,k,destkey,info in [('driver','driverId','drivers',drivers),('constructor','constructorId','teams',teams)]:
 rows={(int(r['year']),r[k]):stats(r) for r in table('seasons-'+srcname+'s') if int(r['totalRaceEntries'])}
 positions=collections.defaultdict(dict); standings=collections.defaultdict(dict)
 for r in table('races-'+srcname+'-standings'):
  code=int(r['year']),r[k],r.get('engineManufacturerId')
  positions[code][int(r['round'])]=num(r['positionNumber'])
  standings[code][int(r['round'])]=num(r['points'])
 official=list(table('seasons-'+srcname+'-standings'))
 combos=collections.Counter((int(r['year']),r[k]) for r in official)
 def add(r):
  ident=r[k]; yr=int(r['year']); e=r.get('engineManufacturerId')
  code=yr,ident,e
  base=info[ident]
  base['first']=min(base.get('first',yr),yr);base['last']=max(base.get('last',yr),yr)
  out=dict(id=ident,**rows[yr,ident])
  if k=='driverId':
   out['team'],out['number']=lastteam.get((yr,ident),(None,None))
  else:
   out.update(specs(yr,ident,e))
   if combos[yr,ident]>1:
    m=teamstats[yr,ident,e]
    for f in ('poles','wins','podiums','fastest'): out[f]=m[f]
    out['starts']=sum(1 for key in m if key.isnumeric())
  out['position']=num(r.get('positionNumber'))
  if 'points' in r: out['points']=num(r['points'])
  if r.get('positionText') and not out['position']: out['status']=r['positionText']
  if 'points' not in r and k=='constructorId' and yr<1958: out['points']=None
  for field,source in [('positions',positions),('progress',standings)]:
   out[field]=[source[code].get(rr['round']) for rr in seasons[yr]['races']] if code in source else []
  seasons[yr][destkey].append(out)
 for r in official: add(r)
 for yr,ident in rows:
  if (yr,ident) not in combos: add({'year':yr,k:ident})
for entrant in y('seasons/2027/entrants'):
 t=entrant['constructorId']
 def upcoming(id): return dict(id=id,position=None,points=None,wins=0,poles=0,starts=0,fastest=0,podiums=0,progress=[],positions=[])
 seasons[2027]['teams'].append(dict(**upcoming(t),car=y('chassis/'+entrant['chassisId'])['name'],engine=y('engines/'+entrant['engineId'])['fullName'],supplier=entrant['engineManufacturerId']))
 for driver in entrant['drivers']:
  id=driver['driverId']
  seasons[2027]['drivers'].append(dict(**upcoming(id),team=t,number=drivers[id]['number']))
out=dict(drivers=drivers,teams=teams,circuits=circuits,seasons=seasons)
for c in list(circuits.values())+list(races.values()): assert (dest/'tracks'/(c['layout']+'.svg')).exists()
for yr,s in seasons.items():
 assert all(rr['round']==i+1 for i,rr in enumerate(s['races']))
 assert all(rr['results'] or yr==2027 for rr in s['races'])
 if yr<2027:
  assert s['drivers'][0]['position']==1
  if yr>=1958: assert s['teams'][0]['position']==1
for field in (drivers,teams):
 print('No first:',[i for i,d in field.items() if 'first' not in d])
print('No team:',[i for i,d in drivers.items() if 'team' not in d])
print('No season team:',[(yr,d['id']) for yr,s in seasons.items() for d in s['drivers'] if not d['team']])
print(len(drivers),len(teams),len(circuits),len(races))
(dest/'archive.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
