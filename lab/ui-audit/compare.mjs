import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import assert from 'node:assert/strict';

const before = resolve(process.env.AUDIT_BASELINE);
const after = resolve(process.env.AUDIT_OUTPUT);
assert.ok(after !== before && !after.startsWith(process.cwd()+'/') && after!==process.cwd());
const files = dir => readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.json')).sort();
const records = files(before);
assert.deepEqual(files(after),records,'Different screen inventory');
const read = (dir,file) => JSON.parse(readFileSync(join(dir,file)));
const esc = text => String(text ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const attempts = new Set(['changed','verified','activated-unconfirmed']);
const count = record => record.results.filter(x=>attempts.has(x.status)).length;
const url = (dir,file) => esc(relative(after,join(dir,file)));
let changed=0, same=0, added=0, missing=0, fewer=0;
const sections = records.map(file=>{
  const a=read(before,file), b=read(after,file);
  for(const key of ['role','lang','width','key','query']) assert.equal(a[key],b[key],file);
  assert.deepEqual(a.view,b.view,file);
  const root=file.slice(0,-5);
  const pictures=dir=>b.key==='journeys'
    ? readdirSync(join(dir,b.role,b.lang,String(b.width)))
        .filter(x=>x.startsWith('journey-') && x.endsWith('.jpg'))
        .map(x=>join(b.role,b.lang,String(b.width),x))
    : [root+'.jpg'];
  const photos=[...new Set([...pictures(before),...pictures(after)])].sort();
  const pairs=photos.map(pic=>{
    const present=existsSync(join(before,pic));
    assert.ok(existsSync(join(after,pic)),pic);
    const different=present && !readFileSync(join(before,pic)).equals(readFileSync(join(after,pic)));
    if(!present) added++;
    else if(different) changed++;
    else same++;
    const img=dir=>'<a href="'+url(dir,pic)+'" target="_blank"><img loading="lazy" src="'+url(dir,pic)+'" alt="'+esc(pic)+'"></a>';
    return '<h3>'+esc(pic.split('/').pop())+' / '+(!present?'Mới':different?'Ảnh khác':'Ảnh giống')+
      '</h3><div class="pair">'+(present?img(before):'<span>Chưa có</span>')+img(after)+'</div>';
  }).join('');
  // Match repeated labels by occurrence within a route. A renamed control can appear as removed.
  const key=x=>JSON.stringify([x.path,x.name]);
  const seen=new Map();
  for(const x of b.results) seen.set(key(x),(seen.get(key(x))||0)+1);
  const absent=a.results.filter(x=>{
    const n=seen.get(key(x))||0;
    if(n)seen.set(key(x),n-1);
    return !n;
  });
  missing+=absent.length;
  if(count(a)>count(b)) fewer++;
  const label=[b.role,b.lang,b.width,b.key,b.query].filter(Boolean).join(' / ');
  return '<details data-review="'+!!absent.length+'"><summary>'+esc(label)+' — '+count(a)+' → '+count(b)+
    ' lượt thử</summary><template>'+
    (absent.length?'<p>Nhãn cũ cần đối chiếu</p><ul>'+absent.map(x=>'<li>'+esc(x.path)+' / '+esc(x.name)+'</li>').join('')+'</ul>':'')+
    '<div class="pair"><a href="'+url(before,file)+'">Trước / Nhật ký</a><a href="'+url(after,file)+'">Sau / Nhật ký</a></div>'+pairs+'</template></details>';
});
writeFileSync(join(after,'comparison.html'),`<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>HUMORA / Đối chiếu</title>
<style>body{font:15px/1.6 system-ui;color:#19273b;max-width:1400px;margin:2rem auto;padding:0 1rem}header{position:sticky;top:0;padding:12px 0;background:white}input{padding:8px}details{border-top:1px solid #dce3eb}summary{cursor:pointer;padding:10px 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pair>*{min-width:0}img{max-width:100%}a{color:#243dc0}</style>
<a href="index.html">Kiểm kê</a><h1>Đối chiếu trước và sau</h1>
<p>${records.length} bản ghi. ${changed} cặp ảnh khác nhau, ${same} cặp giống nhau và ${added} ảnh mới.
So sánh tệp ảnh theo từng byte. Ngày giờ và dữ liệu mẫu có thể làm thay đổi ảnh.</p>
<p>${missing} lượt không khớp nhãn hoặc đường dẫn cũ. ${fewer} bản ghi có ít lượt thử hơn. Kiểm tra ảnh và nhật ký để phân biệt đổi nhãn với mất thao tác.</p>
<header><input type="search" placeholder="Tài khoản, màn, kích thước"> <label><input type="checkbox"> Có nhãn cần đối chiếu</label></header>
${sections.join('\n')}<script>
const [q,review]=document.querySelectorAll('input'),items=document.querySelectorAll('details');
for(const el of items)el.ontoggle=()=>{const t=el.querySelector('template');if(el.open&&t)t.replaceWith(t.content)};
document.oninput=()=>{for(const el of items)el.hidden=!el.querySelector('summary').textContent.toLowerCase().includes(q.value.toLowerCase())||(review.checked&&el.dataset.review!=='true')};
</script></html>`);
console.log({records:records.length,changed,same,added,missing,fewer});
