// Validates the live deployment: SEO tags, JSON-LD and image alts.
const html = await (await fetch('https://grafito-a94j.netlify.app/')).text();
const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
const data = JSON.parse(ld[1]);
const graph = data['@graph'];
console.log('JSON-LD valido · nodos:', graph.map((node) => node['@type']).join(', '));
console.log('title:', html.match(/<title>(.*?)<\/title>/)[1]);
console.log('description:', /name="description" content="([^"]+)/.exec(html)?.[1].slice(0, 90) + '…');
console.log('canonical:', /rel="canonical" href="([^"]+)/.exec(html)?.[1]);
console.log('og:image:', /property="og:image" content="([^"]+)/.exec(html)?.[1]);
const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] || '';
console.log('h1:', h1.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
const imgs = html.match(/<img[^>]*>/g) || [];
console.log('imgs con alt:', imgs.filter((tag) => /alt="[^"]+"/.test(tag)).length, 'de', imgs.length);
console.log('h2s:', [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim()).slice(0, 8));
