# SEO audit of the built site (run after npm run build): titles <=65 chars, descriptions 70-160, one H1, canonical, og:image,
# valid JSON-LD, sitemap coverage, duplicate titles/descriptions and broken internal links. Usage: python3 tools/seo_audit.py
import os, re, json, html, collections, sys
D='dist'; SITE='https://grittech.io'
pages={}
for base,_,files in os.walk(D):
    for f in files:
        if f.endswith('.html'):
            p=os.path.join(base,f); rel='/'+os.path.relpath(p,D).replace('index.html','')
            if rel.endswith('.html'): rel=rel[:-5]
            pages[rel]=open(p,encoding='utf-8',errors='replace').read()
def g(rx,s):
    m=re.search(rx,s,re.S|re.I); return html.unescape(m.group(1).strip()) if m else None
sm=open(D+'/sitemap.xml').read(); smurls=set(u.replace(SITE,'') for u in re.findall(r'<loc>([^<]+)</loc>',sm))
issues=collections.defaultdict(list); titles=collections.defaultdict(list); descs=collections.defaultdict(list)
for url,s in sorted(pages.items()):
    noindex=bool(re.search(r'<meta[^>]+name="robots"[^>]+noindex',s,re.I))
    if url.startswith(('/demo/','/admin','/account','/checkout','/prompter')) : continue
    t=g(r'<title>(.*?)</title>',s); d=g(r'<meta[^>]+name="description"[^>]+content="([^"]*)"',s)
    c=g(r'<link[^>]+rel="canonical"[^>]+href="([^"]+)"',s)
    h1=len(re.findall(r'<h1[\s>]',s,re.I))
    if noindex:
        if url in smurls: issues[url].append('noindex but in sitemap')
        continue
    if not t: issues[url].append('no title')
    else:
        titles[t].append(url)
        if len(t)>65: issues[url].append('title %d chars: %s'%(len(t),t))
    if not d: issues[url].append('no description')
    else:
        descs[d].append(url)
        if len(d)>160: issues[url].append('desc %d chars'%len(d))
        if len(d)<70: issues[url].append('desc short %d: %s'%(len(d),d))
    if not c: issues[url].append('no canonical')
    elif c.replace(SITE,'')!=url and not c.endswith(url): issues[url].append('canonical -> '+c)
    if h1!=1: issues[url].append('%d h1'%h1)
    if not re.search(r'property="og:image"',s): issues[url].append('no og:image')
    for blk in re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S):
        try: json.loads(blk)
        except Exception as e: issues[url].append('bad JSON-LD: %s'%e)
    if url not in smurls and not noindex and not url.endswith('/404'): issues[url].append('not in sitemap')
    for img in re.findall(r'<img\b[^>]*>',s):
        if 'alt=' not in img: issues[url].append('img no alt'); break
for t,u in titles.items():
    if len(u)>1: issues['DUP TITLE'].append('%s -> %s'%(t,u[:4]))
for d,u in descs.items():
    if len(u)>1: issues['DUP DESC'].append('%s -> %s'%(d[:60],u[:4]))
for u in smurls:
    if u not in pages and u.rstrip('/') not in pages: issues['SITEMAP 404'].append(u)
# broken internal links
targets=set(pages)|{u.rstrip('/') for u in pages}
broken=collections.Counter()
for url,s in pages.items():
    for h in re.findall(r'href="(/[^"#?]*)',s):
        if h.startswith(('/media/','/assets/','/free/','/downloads/','/demo/','/journal/feed')) or re.search(r'\.\w{2,5}$',h): 
            if re.search(r'\.\w{2,5}$',h) and not os.path.exists(D+h) and not h.startswith('/downloads/'): broken[h]+=1
            continue
        if h not in targets and h.rstrip('/') not in targets and h+'index.html' not in targets: broken[h]+=1
print('pages',len(pages),'sitemap',len(smurls))
for k,v in sorted(issues.items()):
    for x in v[:6]: print(k,'|',x)
print('BROKEN', broken.most_common(30))
