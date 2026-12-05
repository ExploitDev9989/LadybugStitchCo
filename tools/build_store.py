import json, urllib.request, hashlib, html
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup

root=Path(__file__).parent.parent/'storefront'
root.mkdir(exist_ok=True)
(root/'assets').mkdir(exist_ok=True)
source=json.loads((Path(__file__).parent/'source'/'shop-source.json').read_text())
assets={}
def asset(url):
    url=url.split('?')[0]
    if url not in assets:
        ext=Path(url).suffix.lower()
        if ext not in ['.png','.jpg','.jpeg','.webp']: ext='.jpg'
        assets[url]='/assets/'+hashlib.sha256(url.encode()).hexdigest()[:16]+ext
    return assets[url]
def clean(s): return BeautifulSoup(s or '', 'html.parser').get_text(' ',strip=True)
products=[]
for p in source['items']:
    products.append(dict(id=p['id'],name=p['title'],url=p['fullUrl'],description=clean(p.get('excerpt')),categories=p.get('categoryIds',[]),images=[asset(i['assetUrl']) for i in p.get('items',[]) if i.get('assetUrl')] or [asset(p['assetUrl'])],variants=[dict(id=v['id'],sku=v.get('sku'),options=v.get('attributes',{}),price=v['salePrice'] if v.get('onSale') else v['price'],available=v.get('unlimited',False) or v.get('qtyInStock',0)>0) for v in p['variants']]))
(root/'catalog.json').write_text(json.dumps(products,indent=2),encoding='utf-8')
logo=asset('https://images.squarespace-cdn.com/content/v1/6aafe67673acaa4da7b3d17b/a71724e0-628c-4693-a55a-a097c65d636f/Untitled+design.png')
studio=asset('https://images.squarespace-cdn.com/content/v1/6aafe67673acaa4da7b3d17b/86c0518a-b261-493c-a3d0-d931c5941404/3C084C76-AFDF-433B-9F9C-1447566E23D9.png')
esc=html.escape
nav=[('Home','/'),('Shop','/shop'),('Customization Options','/customization-options'),('About','/about'),('Contact','/contact')]
def page(title,body,path,home=False):
    links=''.join(f'<a href="{url}" '+('aria-current="page"' if path==url else '')+f'>{label}</a>' for label,url in nav)
    out=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(title)} | Ladybug Stitch Co.</title><meta name="description" content="Custom and live embroidery, thoughtfully stitched with love. Shop personalized apparel, bags and accessories from Ladybug Stitch Co."><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Newsreader:opsz,wght@6..72,400;6..72,500&display=swap" rel="stylesheet"><link rel="stylesheet" href="/styles.css"><script type="module" src="/app.js?v=live-only-1"></script></head><body class="{'home' if home else ''}"><a class="skip" href="#main">Skip to content</a><div class="preview">Made to order · Please allow 7–14 business days for processing.</div><header><a class="brand" href="/">Ladybug Stitch Co.</a><button class="menu-toggle" aria-expanded="false" aria-controls="navigation">Menu</button><nav id="navigation" aria-label="Main navigation">{links}<a href="/cart">Cart <span data-cart-count>0</span></a></nav></header><main id="main">{body}</main><footer><div><a class="brand" href="/">Ladybug Stitch Co.</a><p>Custom &amp; Live Embroidery</p><a href="https://www.instagram.com/ladybug_stitchco/">Instagram</a> · <a href="https://www.facebook.com/share/1BqpgDePqr/">Facebook</a></div><div><h2>Processing &amp; Order Info</h2><p>Most of LSC pieces are made to order! Because we do not keep large quantities of blanks on hand, your item may need to be ordered specifically for your purchase before it can be embroidered.</p><p>Please allow 7–14 business days for processing. Need it by a specific date? <a href="/contact">Please reach out before ordering</a> and we’ll do our best to accommodate your timeline!</p></div></footer><div id="notice" role="status" aria-live="polite"></div></body></html>'''
    dest=root/'index.html' if path=='/' else root/path.strip('/')/'index.html'
    dest.parent.mkdir(parents=True,exist_ok=True); dest.write_text(out,encoding='utf-8')
def cards(ps):
    out=''
    for p in ps:
        prices=[v['price'] for v in p['variants']]
        price=('from ' if min(prices)!=max(prices) else '')+f'${min(prices)/100:.2f}'
        out+=f'<article class="product-card"><a href="{p["url"]}"><img loading="lazy" src="{p["images"][0]}" alt="{esc(p["name"])}"><h2>{esc(p["name"])}</h2></a><p>{price}</p><a class="text-link" href="{p["url"]}">Choose options</a></article>'
    return out
def form():
    return '''<form id="inquiry" action="https://formsubmit.co/Kimberly.l.Quiroz@gmail.com" method="POST"><input type="hidden" name="_subject" value="Ladybug Stitch Co. — Custom Order Request"><input type="hidden" name="_template" value="table"><div class="form-row"><label>First name <input name="firstName" autocomplete="given-name" required></label><label>Last name <input name="lastName" autocomplete="family-name" required></label></div><label>Phone <input name="phone" type="tel" autocomplete="tel" required></label><label>Email <input name="email" type="email" autocomplete="email" required></label><label>Subject <input name="subject" required></label><label>Message <textarea name="message" rows="6" required></textarea></label><p>Please include your date needed, quantity, colors, budget, and inspiration.</p><div class="form-actions"><button class="button" type="submit" name="action" value="send" aria-describedby="submission-note">Submit request</button><button class="button button-secondary" type="submit" name="action" value="download">Download request</button></div><p id="submission-note" class="form-note">Submit your details to Ladybug Stitch Co. via FormSubmit, or download a copy for your records.</p><p id="form-status" role="status"></p></form>'''
    
page('Personally customized, just for you.',f'''<section class="hero"><h1>Personally customized, just for you.</h1><img src="{logo}" alt="Ladybug Stitch Co. Custom & Live Embroidery — sewing machine on pink stripes" fetchpriority="high"></section><section class="section"><div class="section-heading"><h2>Seasonal Favorites</h2><p>Handpicked seasonal-favorite sweatshirts, crafted for maximum cozy comfort and style.</p></div><div class="products featured">{cards([products[13],products[0]])}</div><a class="button centered" href="/shop">Shop the collection</a></section><section class="story section"><img loading="lazy" src="{studio}" alt="The Ladybug Stitch Co. embroidery station"><div><h2>Our Happy Place</h2><p>Inspired by my Granny and rooted in family, Ladybug Stitch Co. is my little corner of creativity. Every piece is thoughtfully stitched with love, personality, and the hope of becoming part of someone’s story.</p><a class="button" href="/about">Learn More</a></div></section><section class="social section"><h2>Follow the Fun</h2><a href="https://www.instagram.com/ladybug_stitchco/">Instagram</a> · <a href="https://www.facebook.com/share/1BqpgDePqr/">Facebook</a></section><section class="section inquiry"><h2>Custom Order Form</h2>{form()}</section>''','/',True)
cats=source['nestedCategories']['categories']
for category in [None]+cats:
    path=category['fullUrl'] if category else '/shop'
    filt=''.join(f'<a '+('aria-current="page"' if path==u else '')+f' href="{u}">{esc(n)}</a>' for n,u in [('All','/shop')]+[(c['displayName'].replace('Accesories','Accessories'),c['fullUrl']) for c in cats])
    ps=[p for p in products if not category or category['id'] in p['categories']]
    page('Shop',f'<section class="section shop"><h1>Thoughtfully stitched. Uniquely yours.</h1><nav class="filters" aria-label="Product categories">{filt}</nav><label class="search">Find something special<input type="search" id="product-search" placeholder="Search the collection"></label><p id="result-count" role="status">{len(ps)} products</p><div class="products">{cards(ps)}</div><p id="no-results" hidden>No pieces match your search. Try another word.</p></section>',path)
for p in products:
    options=''.join(f'<option value="{v["id"]}" '+('disabled' if not v['available'] else '')+f'>{esc(" / ".join(v["options"].values()) or "Standard")} — ${v["price"]/100:.2f}'+(' (Sold out)' if not v['available'] else '')+'</option>' for v in p['variants'])
    gallery=''.join(f'<img loading="lazy" src="{src}" alt="{esc(p["name"])} — view {i+1}">' for i,src in enumerate(p['images']))
    page(p['name'],f'''<section class="section"><a class="text-link" href="/shop">Back to shop</a><div class="product-detail"><div class="gallery">{gallery}</div><div class="product-info"><h1>{esc(p['name'])}</h1><p>{esc(p['description'])}</p><form id="add-product" data-product="{p['id']}"><label>Choose your option<select name="variant" required><option value="">Select an option</option>{options}</select></label><label>Quantity<input name="quantity" type="number" min="1" max="99" step="1" value="1" required></label><label>Personalization notes <span>(optional)</span><textarea name="notes" rows="3" maxlength="500" placeholder="Name, initials, thread color, or other requests"></textarea></label><p>For font and thread inspiration, see our <a href="/customization-options">customization options</a>.</p><button class="button" type="submit">Add to cart</button></form><p class="processing">Made to order · Please allow 7–14 business days for processing.</p></div></div></section>''',p['url'])
for slug in ['about','contact','customization-options']:
    soup=BeautifulSoup((Path(__file__).parent/'source'/(slug+'.html')).read_text(encoding='utf-8'),'html.parser')
    main=soup.select_one('main'); blocks=[]
    for block in main.select('.sqs-html-content'):
        for el in block.select('h1,h2,h3,p'):
            if el.get_text(strip=True): blocks.append(f'<{el.name}>{esc(el.get_text(" ",strip=True))}</{el.name}>')
    imgs=[]
    for i in main.select('img'):
        url=i.get('data-src') or i.get('src')
        if url and url.startswith('http'):
            loc=asset(url)
            if loc not in [x[0] for x in imgs]: imgs.append((loc,i.get('alt') or 'Ladybug Stitch Co. customization reference'))
    images=''.join(f'<img loading="lazy" src="{u}" alt="{esc(a)}">' for u,a in imgs)
    title={'about':'A Name Stitched With Love','contact':'Let’s Chat!','customization-options':'Customization Options'}[slug]
    body=f'<section class="section editorial"><h1>{title}</h1><div class="prose">'+''.join(blocks)+'</div><div class="reference-images">'+images+'</div>'
    if slug=='contact': body+=form()
    if slug=='customization-options': body+='<p class="center"><a class="button" href="/contact">Plan your custom piece</a></p>'
    page(title,body+'</section>','/'+slug)
page('Your Cart','<section class="section cart"><h1>Your Cart</h1><div id="cart-items"></div><div id="cart-summary"></div><a class="text-link" href="/shop">Continue shopping</a></section>','/cart')
def download(item):
    url,path=item; dest=root/path.lstrip('/')
    if not dest.exists():
        request=urllib.request.Request(url+'?format=1500w',headers={'User-Agent':'Mozilla/5.0'})
        dest.write_bytes(urllib.request.urlopen(request,timeout=45).read())
    return path
with ThreadPoolExecutor(max_workers=6) as pool: downloaded=list(pool.map(download,assets.items()))
(root/'asset-sources.json').write_text(json.dumps(assets,indent=2),encoding='utf-8')
print(f'Generated {len(products)} products and downloaded {len(downloaded)} images.')
