import {writeFile, access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {seed, date, book, applyMove, reviewMove, offerDecision} from './v2/model.js';
import {prepareInterview} from './offerFixture.js';
import {transition} from './v2/workflow.js';

// Local preview only. Never loaded by the deployed application.
const out = resolve(process.argv[2] || 'dist');
await access(resolve(out,'index.html'));
const cases = [];
function add(title, detail, setup, steps) {
  const db = seed();
  setup(db);
  cases.push({title, detail, db, steps});
}
const hm = '/demand?role=hiring_manager';
const tam = '/approvals?role=ta_manager';
const cpo = '/approvals?role=cpo';
const ceo = '/approvals?role=ceo';
const offer = '/offers?role=ta_manager&modal=candidate&id=c2';
const release = '/mobility?role=hiring_manager';
const home = '/overview?section=home&role=';
const billing = '/candidates?modal=candidate&id=c2&tab=offer&role=';
add('Tạo yêu cầu', 'Chọn hình thức tuyển, nhập JD, mức kỹ năng, số lượng, ngày cần người. TAM đề xuất khoảng lương. CPO duyệt khi GM và DM đạt mục tiêu trong ngân sách. CEO theo dõi và chỉ duyệt ngoại lệ.', () => {}, [['HM tạo yêu cầu',hm],['TAM',tam],['CPO',cpo],['CEO',ceo]]);
add('Bổ sung JD', 'Backend Engineer · TAM trả về và nêu thông tin thiếu. HM sửa rồi trình lại. Thử để trống lý do trước.', db => {
  db.jobs[6].gate='TA Manager';
}, [['TAM trả về',tam],['HM bổ sung',hm+'&modal=job&id=j6'],['TAM kiểm tra',tam]]);
add('Duyệt dưới mức tối thiểu', 'Backend Engineer · Cần 5, tối thiểu 3, CEO duyệt 2. HM ghi phương án triển khai và xác nhận. Kiểm tra chỉ có 2 suất.', db => {
  const j = db.jobs[6];
  Object.assign(j,{selected:[],checked:[],talentIds:[],qty:5,minPeople:3,monthly:10000,skills:['COBOL'],requesterId:'hiring_manager',low:1000,high:3000,seatPlan:Array.from('ABCDE',id=>({id,kind:'new'}))});
  transition(db,j.id,'CPO',{status:'Budgeted',funded:5,costRows:j.seatPlan.map(()=>({high:2200})),actor:'cpo',oppose:true,cpoNote:'Cần xem lại số suất'});
  transition(db,j.id,'CEO',{funded:2,partialReason:'Budget',actor:'ceo',remainder:'TA Manager'});
}, [['HM xác nhận',hm+'&modal=job&id=j6']]);
add('Điều chuyển nội bộ', 'Quang Le · HM nhận và nhân viên đã đồng ý. HM nguồn từ chối có lý do. CEO yêu cầu đổi lịch. HM nguồn đồng ý rồi CPO chốt.', db => {
  const j=db.jobs[0], p=db.people[0];
  j.requesterId='receiving';
  j.requiredPct=50;
  book(db,p.id,{project:'Other',start:date(),pct:50});
  p.assignments[0].managerId='hiring_manager';
  const m=applyMove(db,j.id,p.id,'Phát triển chuyên môn');
  reviewMove(db,m.id,'Hiring Manager','receive','Đạt yêu cầu',false,'receiving');
  reviewMove(db,m.id,'Member','confirm','Đồng ý',false,p.id);
}, [['HM nguồn',release],['CEO xử lý','/mobility?role=ceo'],['HM bàn giao',release],['CPO xác nhận','/mobility?role=cpo']]);
add('CV và phỏng vấn', 'Alex Le · Chuyển sang sàng lọc rồi phỏng vấn. Dùng lịch mẫu đã đặt. Chấm 4/5, ghi căn cứ từng tiêu chí, chọn đạt và tuyển. Kết thúc vòng, mở hồ sơ và trình Offer 1.500 USD.', db => {
  Object.assign(db.candidates[0],{stage:'Attached', consent:'Granted'});
}, [['TA mở CV','/candidates?role=recruiter&modal=candidate&id=c0'],['TAM chấm phiếu','/interviews?role=ta_manager&modal=interview&id=c0&appointment=c0']]);
for (const pending of [true,false]) add(pending?'Hợp đồng chờ ký':'Gửi Offer và nhận lời',
  'Ben Vu · CPO duyệt khoảng 1.900–2.000 USD. '+(pending?'Kiểm tra trạng thái chờ ký và nút gửi bị ẩn.':'TAM ghi mã gửi DEMO-01, xác nhận nhận lời. Ngày đi làm còn ở tương lai.'),
  db => {
    prepareInterview(db,'c2');
    if(pending)db.jobs[2].commercialStatus='Pending Signature';
    offerDecision(db,'c2','Draft',{salary:1900,high:2000,start:date(3),expires:date(2)},'TA Manager');
  }, [['CPO duyệt',cpo],['TAM kiểm tra',offer]]);
add('Nhận việc và tính phí','Ben Vu · TAM ghi chứng từ HR-01 và xác nhận hồ sơ. HM tiếp nhận rồi ghi ngày vào dự án. CPO ghi ngày tính phí theo chứng từ Finance. Dùng ngày 01, 05, 15 tháng 3 năm nay.', db => {
  const start=date().slice(0,4)+'-03-01';
  db.jobs[2].requesterId='hiring_manager';
  prepareInterview(db,'c2');
  Object.assign(db.candidates[2], {stage:'Hired',offer:{state:'Accepted',salary:1900,start,expires:start,version:1},onboarding:{status:'Pending',start}});
}, [['TAM nhận việc','/onboarding?modal=onboard&id=c2&role=ta_manager'],['HM tiếp nhận',home+'hiring_manager'],['HM vào dự án',billing+'hiring_manager'],['CPO tính phí',billing+'cpo']]);

await writeFile(resolve(out,'demo-r1.html'), `<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Recruitment R1 · Demo TA</title>
<style>
body{background:#f4f7fa;color:#193450;font:16px/1.55 system-ui;margin:0}main{max-width:940px;margin:auto;padding:24px}
h1{font-size:clamp(26px,4vw,38px);margin:12px 0}h2{font-size:20px;margin:0}section{background:white;border:1px solid #d3dfe6;border-radius:14px;margin:16px 0;padding:22px}
button,a{font:600 15px system-ui;border:1px solid #b3cbd5;border-radius:8px;padding:12px 16px;margin:4px 6px 4px 0;display:inline-block;color:#14515b;background:white;text-decoration:none;cursor:pointer}
button,section.active{border-color:#00675c}button{background:#00675c;color:white}a:hover,button:hover{background:#164664;color:white}
p{margin:8px 0 16px}nav{display:flex;flex-wrap:wrap;align-items:center;gap:6px}strong{color:#00675c}
</style><main><strong>TALENT RADAR · RECRUITMENT R1</strong><h1>Demo tuyển dụng cùng TA</h1>
<p>Dùng cửa sổ riêng tư. Chọn một tình huống, đăng nhập demo nếu được hỏi. Giữ trang này mở và quay lại để đổi vai theo thứ tự. Các bước trong cùng tình huống dùng chung dữ liệu.</p>
<nav>Yêu cầu → Duyệt → Nội bộ hoặc tuyển ngoài → Nhận việc → Tính phí</nav>
<p>Chỉ dùng dữ liệu mẫu. Mỗi lần bắt đầu sẽ thay bộ dữ liệu demo ở địa chỉ này. Không gửi thư thật.</p>
<div id="list"></div><button id="restore">Khôi phục dữ liệu trước buổi demo</button></main>
<script>
const cases=${JSON.stringify(cases).replaceAll('<','\\u003c')};
if(!['localhost','127.0.0.1'].includes(location.hostname))throw Error('Local demo only');
const key='seta-workforce-sandbox-v2', backup=key+'-r1-backup';
for (const [i,c] of cases.entries()){
  const section=document.createElement('section');
  section.innerHTML='<h2>0'+(i+1)+' · '+c.title+'</h2><p>'+c.detail+'</p>';
  const start=document.createElement('button');
  start.textContent='Bắt đầu';
  section.append(start);
  const steps=document.createElement('span');
  steps.hidden=true;
  for(const [label,url] of c.steps){
    const a=document.createElement('a');
    a.href=url+'&lang=vi';a.target='recruitmentDemo';a.textContent=label;steps.append(a);
  }
  start.onclick=()=>{
    if(!confirm('Nạp tình huống mới và thay dữ liệu mẫu đang dùng?'))return;
    if(!localStorage.getItem(backup))localStorage.setItem(backup,JSON.stringify(localStorage.getItem(key)));
    c.db.revision=(JSON.parse(localStorage.getItem(key)||'{}').revision||0)+1;
    localStorage.setItem(key,JSON.stringify(c.db));
    for(const el of document.querySelectorAll('section')){el.classList.remove('active');el.querySelector('span').hidden=true}
    section.classList.add('active');steps.hidden=false;steps.firstChild.click();
  };
  section.append(steps);document.querySelector('#list').append(section);
}
document.querySelector('#restore').onclick=()=>{
  if(!localStorage.getItem(backup))return alert('Chưa nạp tình huống.');
  if(!confirm('Đóng tab thao tác trước khi khôi phục. Tiếp tục?'))return;
  const original=JSON.parse(localStorage.getItem(backup));
  if(original===null)localStorage.removeItem(key);else localStorage.setItem(key,original);
  localStorage.removeItem(backup);location.reload();
};
</script></html>`);
