// Local demo only. A delegated Microsoft token stays in the server process.
export function interviewMail(server) {
  server.middlewares.use('/interview-mail', async (req,res)=>{
    const finish = code => { res.statusCode=code; res.end(); };
    const host=req.headers.host;
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
        !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
        req.headers.origin !== 'http://'+host || req.method!=='POST' ||
        req.headers['content-type']!=='application/json') return finish(403);
    const token=process.env.TR_GRAPH_MAIL_TOKEN;
    if(!token) return finish(503);
    try {
      let raw='';
      req.setEncoding('utf8');
      for await(const chunk of req){raw+=chunk;if(raw.length>32000)return finish(413);}
      const {subject,message,email,start,duration,location,uid,sequence,cancelled=false}=JSON.parse(raw);
      if(typeof cancelled!=='boolean' || !Array.isArray(email) || !email.length || email.length>30 ||
        !email.every(a=>typeof a==='string' && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(a)) ||
        typeof subject!=='string' || !subject.trim() || /[\r\n]/.test(subject) || subject.length>180 ||
        typeof message!=='string' || typeof location!=='string' ||
        !Number.isFinite(Date.parse(start)) || Date.parse(start)<=Date.now() ||
        !Number.isInteger(duration) || duration<15 || duration>240 ||
        !/^[a-z0-9_-]{1,100}$/i.test(uid) || !Number.isSafeInteger(sequence)) return finish(400);
      const result=await fetch('https://graph.microsoft.com/v1.0/me/sendMail',{
        method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        signal:AbortSignal.timeout(15000),
        body:JSON.stringify({message:{
          subject,body:{contentType:'Text',content:mailText({message,start,duration,location})},
          bccRecipients:email.map(address=>({emailAddress:{address}})),
          attachments:[{'@odata.type':'#microsoft.graph.fileAttachment',name:'interview.ics',
            contentType:'text/calendar',contentBytes:Buffer.from(calendarFile({subject,message,start,duration,location,uid,sequence,cancelled})).toString('base64')}]
        }})
      });
      finish(result.ok?202:502);
    }catch{finish(502);}
  });
}
import {calendarFile,mailText} from '../lab/v2/invitation.js';
