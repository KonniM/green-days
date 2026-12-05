#!/usr/bin/env python3
"""Baut js/library.js aus den Recherche-Daten in data/ (fehlende Dateien = leere Listen)."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(name, default):
    p = os.path.join(ROOT, 'data', name)
    if not os.path.exists(p):
        return default
    with open(p, encoding='utf-8') as f:
        return json.load(f)
strength = load('research_strength.json', {})
technique = load('research_technique.json', {})
mobility = load('research_mobility.json', {})
principles = load('principles.json', [])
def tagged(items, tag):
    out = []
    for p in items or []:
        q = dict(p); q.setdefault('tag', tag); out.append(q)
    return out
def clean_video(x):
    v = x.get('video')
    if not v or not isinstance(v, dict) or not v.get('url'):
        x['video'] = None
    return x
lib = {
    'exercises': [clean_video(x) for x in strength.get('exercises', [])],
    'skills': [clean_video(x) for x in technique.get('skills', [])],
    'mobility': [clean_video(x) for x in mobility.get('exercises', [])],
    'routines': mobility.get('routines', []),
    'assessments': [clean_video(x) for x in mobility.get('assessments', [])],
    'principles': principles + tagged(technique.get('frameworks'), 'Technik-Praxis') + tagged(strength.get('principles'), 'Kraft & Energiesysteme') + tagged(mobility.get('principles'), 'Mobility'),
}
# --- Kurzfassungen, 10-Sekunden-Clips, Ziele, Benchmarks ---
ones = load('skills_min.json', {})
for x in lib['skills']:
    if ones.get(x['id']):
        x['one_de'] = ones[x['id']]
clips = load('clips.json', {})
def yt(u):
    import re
    m = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([\w-]{11})', u or '')
    return m.group(1) if m else None
for k in ('skills', 'mobility', 'exercises'):
    for x in lib[k]:
        c = clips.get(x['id'])
        if not c:
            continue
        if c.get('replaced') and c.get('video'):
            x['video'] = {'url': 'https://www.youtube.com/watch?v=' + c['video'], 'title': c.get('title') or '', 'channel': c.get('channel') or ''}
        if c.get('start_s') is not None and c.get('end_s') is not None and c.get('confidence') in ('high', 'medium'):
            x['clip'] = {'v': c['video'], 's': int(c['start_s']), 'e': int(c['end_s'])}
            if c.get('needs_sound'):
                x['clip']['snd'] = 1
# --- Bewegungsprinzipien und genauere Prüfpunkte je Technik ---
moves = load('technique_principles.json', {})
skill_ids = {x['id'] for x in lib['skills']}
lib['moves'] = []
for p in moves.get('principles', []):
    p = dict(p)
    p['skills'] = [s for s in p.get('skills', []) if s in skill_ids]
    lib['moves'].append(p)
watch = load('skills_watch.json', {}).get('skills', {})
for x in lib['skills']:
    w = watch.get(x['id'])
    if w:
        for k in ('what_de', 'watch_de', 'right_de', 'elite_de', 'when_de'):
            if w.get(k):
                x[k] = w[k]
# --- Konkrete Hinweise aus Videos (Hooper's Beta, Lattice Training): Tipps mit Videostelle, je Video eine Lektion ---
vt = load('video_tips.json', {})
move_ids = {p['id'] for p in lib['moves']}
tips, guides = [], []
for vid, v in (vt.get('videos') or {}).items():
    ids = []
    for i, t in enumerate(v.get('tips', [])):
        if t.get('start_s') is None or t.get('end_s') is None or t['end_s'] <= t['start_s'] or not t.get('do_de'):
            continue
        t = dict(t); t['id'] = '%s-%d' % (vid, i + 1); t['video'] = vid
        t['start_s'], t['end_s'] = int(t['start_s']), int(min(t['end_s'], t['start_s'] + 90))
        t['skills'] = [s for s in t.get('skills', []) if s in skill_ids]
        t['principles'] = [s for s in t.get('principles', []) if s in move_ids]
        tips.append(t); ids.append(t['id'])
    if ids:
        guides.append({'id': vid, 'name_de': v.get('name_de') or v.get('title'), 'title': v.get('title'), 'channel': v.get('channel'), 'summary_de': v.get('summary_de', ''), 'topic': v.get('topic', 'technik'), 'tips': ids})
# --- Instagram-Tipps (@boogipark_climber): je Thema eine Sammlung, jeder Hinweis mit seinem Reel ---
ig = load('insta_tips.json', {})
IG_TOPICS = {'board': 'Board & steil', 'fuss': 'Füße & Platte', 'dynamik': 'Dynamik', 'griff': 'Griffe & Hände', 'koerper': 'Körperposition',
             'taktik': 'Taktik & Projektieren', 'technik': 'Technik allgemein', 'training': 'Training & Aufwärmen', 'gesund': 'Verletzungen & Pflege'}
ig_groups, ig_posts = {}, 0
for post in ig.get('posts', []):
    if not post.get('keep') or not post.get('tips'):
        continue
    topic = post.get('topic') if post.get('topic') in IG_TOPICS else 'technik'
    ig_posts += 1
    for i, t in enumerate(post['tips']):
        if not t.get('do_de'):
            continue
        t = dict(t); t['id'] = 'ig-%s-%d' % (post['code'], i + 1)
        t['ig'], t['igType'] = post['code'], 'p' if post.get('type') == 'p' else 'reel'
        t['guide'] = 'ig-boogipark-' + topic
        if not t.get('title_de'):
            t['title_de'] = post.get('name_de', '')
        t['skills'] = [s for s in t.get('skills', []) if s in skill_ids]
        t['principles'] = [s for s in t.get('principles', []) if s in move_ids]
        tips.append(t); ig_groups.setdefault(topic, []).append(t['id'])
for topic, ids in ig_groups.items():
    guides.append({'id': 'ig-boogipark-' + topic, 'ig': True, 'name_de': 'Boogipark: ' + IG_TOPICS[topic], 'title': '',
                   'channel': '@boogipark_climber (Instagram)', 'topic': topic, 'tips': ids,
                   'summary_de': 'Hinweise aus den Reels von @boogipark_climber, auf Deutsch zusammengefasst. Zu jedem Hinweis gehört sein Reel.'})
lib['vtips'] = {'tips': tips, 'guides': guides, 'igPosts': ig_posts}
goals = load('goals.json', {})
lib['goals'] = []
for g in goals.get('goals', []):
    g = dict(g)
    for st in g.get('steps', []):
        v = st.get('video') or {}
        vid = yt(v.get('url'))
        if vid and v.get('start_s') is not None and v.get('end_s') is not None:
            st['clip'] = {'v': vid, 's': int(v['start_s']), 'e': int(v['end_s'])}
            if v.get('needs_sound'):
                st['clip']['snd'] = 1
    lib['goals'].append(g)
bench = goals.get('benchmarks', {})
lib['bench'] = {}
for k in ('finger', 'pull'):
    b = bench.get(k) or {}
    lib['bench'][k] = {'pts': [[r['v'], r['value']] for r in b.get('by_grade', []) if r.get('value') is not None], 'test_de': b.get('test_de'), 'caveats_de': b.get('caveats_de'), 'sources': b.get('sources', [])}
# --- Verletzungs-Helfer ---
injury = load('injury.json', {})
for c in injury.get('conditions', []):
    for ph in c.get('phases', []):
        for x in ph.get('exercises', []):
            v = x.get('video') or {}
            vid = yt(v.get('url'))
            if vid and v.get('start_s') is not None and v.get('end_s') is not None and v['end_s'] > v['start_s']:
                x['clip'] = {'v': vid, 's': int(v['start_s']), 'e': int(v['end_s']), 'snd': 1}
lib['injury'] = injury
# --- Beweglichkeit: Engpass-Check und Dehnblock für Pancake und Mittelspagat ---
lib['flex'] = load('flex.json', {})
lib['tthemes'] = load('tech_themes.json', {'themes': []})
ids = {}
for k in ('exercises', 'skills', 'mobility'):
    for x in lib[k]:
        if x['id'] in ids:
            x['id'] = k[:3] + '-' + x['id']
        ids[x['id']] = k
with open(os.path.join(ROOT, 'js', 'library.js'), 'w', encoding='utf-8') as f:
    f.write('/* Generiert von tools/build_library.py – nicht von Hand bearbeiten. */\nwindow.LIB = ')
    json.dump(lib, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print({k: (len(v.get('conditions', [])) if k == 'injury' else len(v)) for k, v in lib.items() if k not in ('vtips', 'flex')})
print('Skills mit Prüfpunkten:', sum(1 for x in lib['skills'] if x.get('watch_de')), '| Video-Hinweise:', len(tips), 'aus', len(guides), 'Videos')
print('Clips:', {k: sum(1 for x in lib[k] if x.get('clip')) for k in ('skills', 'mobility')}, 'Ziel-Clips:', sum(1 for g in lib['goals'] for st in g.get('steps', []) if st.get('clip')))
print('mit Video:', {k: sum(1 for x in lib[k] if x.get('video')) for k in ('exercises', 'skills', 'mobility', 'assessments')})
