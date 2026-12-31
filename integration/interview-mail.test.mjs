import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {interviewMail} from './interview-mail.mjs';

test('invitation mail requires opt-in and same-origin requests and includes the updated calendar',async t=>{
  const prior=process.env.TR_GRAPH_MAIL_TOKEN;
  t.after(()=>{if(prior==null)delete process.env.TR_GRAPH_MAIL_TOKEN;else process.env.TR_GRAPH_MAIL_TOKEN=prior;});
  let handler;
  interviewMail({middlewares:{use:(_,fn)=>{handler=fn;}}});
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>({ok:true}));
  const send=async(origin='http://127.0.0.1:5195',extra={})=>{
    const req=Readable.from([JSON.stringify({uid:'test',sequence:2,subject:'Round 2',
      email:['a@example.org','b@example.org'],start:'2099-05-04T09:15:00+07:00',
      duration:45,location:'Room A',message:'Agenda\nHello',...extra})]);
    Object.assign(req,{method:'POST',socket:{remoteAddress:'127.0.0.1'},
      headers:{host:'127.0.0.1:5195',origin,'content-type':'application/json'}});
    const res={end(){}};
    await handler(req,res);
    return res.statusCode;
  };
  delete process.env.TR_GRAPH_MAIL_TOKEN;
  assert.equal(await send(),503);
  process.env.TR_GRAPH_MAIL_TOKEN='mock';
  assert.equal(await send('https://example.org'),403);
  assert.equal(await send(undefined,{email:['not-an-email']}),400);
  assert.equal(fetchMock.mock.callCount(),0);
  assert.equal(await send(),202);
  const {message}=JSON.parse(fetchMock.mock.calls[0].arguments[1].body);
  assert.equal(message.bccRecipients.length,2);
  const ics=Buffer.from(message.attachments[0].contentBytes,'base64').toString();
  assert.match(ics,/DTSTART:20990504T021500Z/);
  assert.match(ics,/DTEND:20990504T030000Z/);
  assert.match(ics,/SEQUENCE:2/);
  assert.equal(await send(undefined,{cancelled:true,sequence:3,subject:'Cancelled'}),202);
  const cancellation=JSON.parse(fetchMock.mock.calls[1].arguments[1].body).message;
  const update=Buffer.from(cancellation.attachments[0].contentBytes,'base64').toString();
  assert.match(update,/METHOD:CANCEL/);
  assert.match(update,/STATUS:CANCELLED/);
  assert.match(update,/SEQUENCE:3/);
  assert.equal(update.match(/UID:.+/)[0],ics.match(/UID:.+/)[0]);
  fetchMock.mock.mockImplementation(async()=>({ok:false}));
  assert.equal(await send(),502);
});
