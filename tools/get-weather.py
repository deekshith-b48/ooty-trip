"""Save the forecast for the route into dist/weather-data.js. Run before building; the page cannot fetch it itself."""
import json, os, urllib.request
from datetime import datetime, timedelta, timezone

TOWNS = {'Bengaluru': (13.033, 77.533), 'Mysuru': (12.304, 76.653), 'Bandipur': (11.668, 76.632), 'Ooty': (11.413, 76.703),
         'Coonoor': (11.346, 76.797), 'Mettupalayam': (11.306, 76.936), 'Salem': (11.664, 78.146)}
DATES = ['2026-12-25', '2026-12-26', '2026-12-27']
# Where the plan puts the group, and when.
STOPS = [(0, '03:00', 'Bengaluru', 'Leave Peenya'), (0, '06:30', 'Mysuru', 'Breakfast'), (0, '08:15', 'Bandipur', 'Forest road'),
         (0, '13:00', 'Ooty', 'Lunch'), (0, '14:15', 'Ooty', 'Doddabetta'), (0, '17:00', 'Coonoor', 'Drive down'), (0, '19:00', 'Mettupalayam', 'Check in'),
         (1, '07:15', 'Mettupalayam', 'Breakfast'), (1, '08:15', 'Coonoor', 'Dolphin’s Nose'), (1, '12:00', 'Coonoor', 'Sim’s Park'),
         (1, '15:30', 'Coonoor', 'Drive back'), (1, '19:00', 'Mettupalayam', 'Evening'),
         (2, '07:30', 'Mettupalayam', 'Breakfast'), (2, '11:00', 'Mettupalayam', 'Leave'), (2, '14:00', 'Salem', 'Lunch'),
         (2, '17:30', 'Bengaluru', 'Near Hosur'), (2, '20:00', 'Bengaluru', 'Home')]

url = ('https://api.open-meteo.com/v1/forecast?latitude=' + ','.join(str(a) for a, _ in TOWNS.values())
       + '&longitude=' + ','.join(str(b) for _, b in TOWNS.values())
       + '&hourly=temperature_2m,precipitation_probability,weather_code,visibility'
       + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
       + f'&timezone=Asia%2FKolkata&start_date={DATES[0]}&end_date={DATES[-1]}')
data = dict(zip(TOWNS, json.load(urllib.request.urlopen(url, timeout=30))))

points = []
for day, time, town, what in STOPS:
    h = data[town]['hourly']
    i = h['time'].index(f'{DATES[day]}T{time[:2]}:00')
    points.append({'d': day, 't': time, 'place': town, 'what': what, 'temp': round(h['temperature_2m'][i]),
                   'rain': h['precipitation_probability'][i], 'code': h['weather_code'][i], 'vis': round(h['visibility'][i])})
daily = [{'d': day, 'place': town, 'min': round(x['temperature_2m_min'][day]), 'max': round(x['temperature_2m_max'][day]),
          'rain': x['precipitation_probability_max'][day], 'code': x['weather_code'][day]}
         for town in ('Ooty', 'Coonoor', 'Mettupalayam') for day, x in ((d, data[town]['daily']) for d in range(3))]

now = datetime.now(timezone(timedelta(hours=5, minutes=30))).strftime('%Y-%m-%dT%H:%M+05:30')
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist', 'weather-data.js')
with open(out, 'w') as f:
    f.write('/* Written by tools/get-weather.py from Open-Meteo (CC BY 4.0). */\nconst WEATHER=' +
            json.dumps({'asOf': now, 'points': points, 'daily': daily}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('saved', len(points), 'points as of', now)
