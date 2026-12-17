import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import assert from 'node:assert/strict';
import {denied} from './catalog.mjs';

const dir=resolve(process.argv[2]);
assert.ok(!dir.startsWith(process.cwd()+'/') && dir!==process.cwd());
const entries=readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.json')).sort();
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const states={changed:'Có thay đổi',verified:'Đã kiểm tra kết quả','activated-unconfirmed':'Đã thử, chưa xác nhận',disabled:'Vô hiệu',unavailable:'Không còn hiện',revealed:'Mới hiện, chưa thử',external:'Liên kết ngoài','no-alternative':'Chỉ một lựa chọn','separate-context':'Kiểm tra riêng',error:'Lỗi'};
const groups={}, totals={};
let main=0, issues=0, restricted=0;
const rows=entries.map(f=>{
  const r=JSON.parse(readFileSync(join(dir,f)));
  const id=f.slice(0,-5);
  const group=groups[r.role]??={main:0,attempts:0,disabled:0,other:0,unconfirmed:0,restricted:0};
  const logs=r.results || [];
  const unavailable=['Không khả dụng','Unavailable'].includes(r.view?.dialog);
  if(unavailable) { restricted++; group.restricted++; }
  const warnings=[r.blocked,r.over && 'Tràn ngang',...r.errors,...(r.problems||[]).map(p=>p.path+' '+p.reason)].filter(Boolean);
  if(unavailable!==denied(r.role,r.query)) warnings.push('Quyền truy cập khác dự kiến');
  if(!r.query && !r.blocked){group.main++;main++}
  if(warnings.length) issues++;
  for(const {status} of logs){
    totals[status]=(totals[status]||0)+1;
    if(status==='activated-unconfirmed') group.unconfirmed++;
    if(['changed','activated-unconfirmed','verified'].includes(status))group.attempts++;
    else if(status==='disabled')group.disabled++;
    else group.other++;
  }
  const photo=id+'.jpg';
  const pictures=existsSync(join(dir,photo))?[photo]:[];
  if(r.key==='journeys'){
    const folder=join(dir,r.role,r.lang,String(r.width));
    for(const image of readdirSync(folder).filter(k=>k.startsWith('journey-')&&k.endsWith('.jpg')))
      pictures.push(relative(dir,join(folder,image)));
  }
  const title=[r.role,r.lang,r.width,r.key,r.query,r.heading,unavailable && 'Giới hạn quyền'].filter(Boolean).join(' / ');
  return '<details data-role="'+esc(r.role)+'" data-view="'+esc(title)+'" data-issue="'+!!warnings.length+'"><summary>'+esc(title)+' ('+logs.length+')</summary>'+
    '<p>'+pictures.map(pic=>'<a target="_blank" href="'+esc(pic)+'">'+esc(pic.split('/').pop())+'</a>').join(' &nbsp; ')+'</p>'+
    warnings.map(w=>'<pre>'+esc(w)+'</pre>').join('')+
    '<details><summary>Nội dung phụ ghi nhận</summary><ul>'+[...new Set(r.notes||[])].map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul></details>'+
    '<template><table><tr><th>Vị trí</th><th>Thao tác</th><th>Kết quả</th><th>Đích / Ghi chú</th></tr>'+
    logs.map(x=>'<tr><td>'+esc(x.path)+' '+esc(x.i)+'</td><td>'+esc(x.name)+'</td><td>'+esc(states[x.status])+'</td><td>'+esc(x.reason||x.destination)+' '+esc(x.effect)+'</td></tr>').join('')+'</table></template></details>';
});
const stats=Object.entries(groups).map(([role,g])=>'<tr><td>'+esc(role)+'</td><td>'+g.main+'</td><td>'+g.attempts+'</td><td>'+g.unconfirmed+'</td><td>'+g.disabled+'</td><td>'+g.other+'</td><td>'+g.restricted+'</td></tr>').join('');
writeFileSync(join(dir,'index.html'),`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kiểm kê HUMORA</title><style>body{max-width:1120px;margin:36px auto;padding:0 16px;font:15px/1.55 system-ui;color:#1a2542}table{width:100%;border-collapse:collapse}td,th{padding:6px 12px;text-align:left;border-bottom:1px solid #dce2f0;overflow-wrap:anywhere}summary{padding:7px;cursor:pointer}header{position:sticky;top:0;background:white;padding:12px 0;border-bottom:2px solid #2844c6}input,select{padding:8px}pre,[data-issue=true]>summary{color:#963624;white-space:pre-wrap}small{color:#46516a}</style>
<h1>HUMORA / Kiểm kê giao diện</h1>
<p>${main} lượt màn chính trên 368 dự kiến. ${entries.length} bản ghi gồm cả luồng bổ sung. ${restricted} lượt bị giới hạn quyền. ${issues} bản ghi có cảnh báo kỹ thuật.</p>
<table><tr><th>Tài khoản</th><th>Màn chính</th><th>Đã thử</th><th>Trong đó chưa rõ kết quả</th><th>Vô hiệu</th><th>Chưa thử / khác</th><th>Hạn chế quyền</th></tr>${stats}</table>
<p>Đếm lượt, gồm cả nút lặp. Có thay đổi nghĩa là giao diện, URL hoặc dữ liệu mẫu đã đổi. Chỉ những dòng có kiểm tra riêng mới xác nhận kết quả mong đợi. Mục khác gồm thao tác chưa thử và cài đặt môi trường. Hạn chế quyền tính theo lượt mở màn.</p>
<p><a href="comparison.html">Đối chiếu trước và sau</a></p>
<small>${Object.entries(totals).map(([k,v])=>states[k]+' '+v).join(' / ')}</small>
<header><select><option value="">Mọi tài khoản</option>${Object.keys(groups).map(k=>'<option>'+esc(k)+'</option>').join('')}</select>
<input type="search" placeholder="Màn, ngôn ngữ, kích thước"> <label><input type="checkbox"> Có cảnh báo</label></header>
<main>${rows.join('\n')}</main><script>
const [q,warn]=document.querySelectorAll('input'),role=document.querySelector('select');
const items=document.querySelectorAll('main>details');
for(const el of items)el.ontoggle=()=>{const t=el.querySelector('template');if(el.open&&t)t.replaceWith(t.content)};
document.oninput=()=>{for(const el of items)el.hidden=(role.value&&el.dataset.role!==role.value)||!el.dataset.view.toLowerCase().includes(q.value.toLowerCase())||(warn.checked&&el.dataset.issue!=='true')};
</script></html>`);
console.log({main,issues,restricted,groups,totals});
