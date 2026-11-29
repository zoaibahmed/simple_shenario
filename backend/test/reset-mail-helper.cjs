const fs = require('node:fs/promises'), path = require('node:path'), crypto = require('node:crypto');
async function resetToken(db,email){
  for(let i=0;i<150;i++){
    const mail=await db.collection('mail_outbox').findOne({to:email,type:'password_reset'},{sort:{createdAt:-1}});
    if(mail?.status==='sent'){
      const raw=await fs.readFile(path.resolve(__dirname,'../../tmp/auth-test-mail',crypto.createHash('sha256').update('password-reset:'+mail._id).digest('hex')+'.eml'),'utf8');
      const decoded=raw.replace(/=\r?\n/g,'').replace(/=([0-9A-F]{2})/gi,(_,v)=>String.fromCharCode(parseInt(v,16)));
      const match=decoded.match(/\/reset-password\?token=([a-f0-9]{64})/);
      if(!match)throw Error('Reset email does not contain a usable link');
      return match[1];
    }
    if(mail?.status==='failed')throw Error('Reset email delivery failed');
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error('Reset email delivery timed out');
}
module.exports={resetToken};
