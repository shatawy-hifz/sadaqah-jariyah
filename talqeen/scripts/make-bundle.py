#!/usr/bin/env python3
"""يبني app/data/bundle.js من ملفات JSON — التطبيق بيقرأ البيانات من السكربت ده، مش بـfetch.
لازم يتشغّل بعد أي تعديل على data/*.json وقبل بناء الـAPK."""
import json, os
base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'data')
def load(n): return json.load(open(os.path.join(base, n), encoding='utf-8'))
out = os.path.join(base, 'bundle.js')
with open(out, 'w', encoding='utf-8') as f:
    f.write('window.TQ_DATA={pages:')
    json.dump(load('pages.json'), f, ensure_ascii=False, separators=(',', ':'))
    f.write(',ayahmap:')
    json.dump(load('ayahmap.json'), f, ensure_ascii=False, separators=(',', ':'))
    f.write(',meta:')
    json.dump(load('meta.json'), f, ensure_ascii=False, separators=(',', ':'))
    f.write(',names:')
    json.dump(load('names.json'), f, ensure_ascii=False, separators=(',', ':'))
    f.write('};\n')
print('bundle.js', os.path.getsize(out), 'bytes')
