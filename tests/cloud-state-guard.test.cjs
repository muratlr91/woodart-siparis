const assert=require('node:assert/strict');
const {createGuard}=require('../cloud-state-guard.js');
(async()=>{
  let remote={revision:1,data:{value:'ilk'}}, backup, reports=[], inFlight=0, maximum=0;
  const guard=createGuard({
    keep:value=>backup=value,
    saved:()=>backup=null,
    report:reason=>reports.push(reason),
    write:async(value,revision)=>{
      maximum=Math.max(maximum,++inFlight);
      await new Promise(resolve=>setTimeout(resolve,value.value==='a'?20:1));
      --inFlight;
      if(remote.revision!==revision)return {conflict:true};
      remote={revision:revision+1,data:value};
      return {revision:remote.revision};
    },
    publish:async()=>{}
  });
  assert.equal(await guard.save({value:'yükleniyor'}),false);
  assert.equal(backup,undefined);
  assert.equal(reports.length,0);
  guard.initialise(1);
  const first=guard.save({value:'a'}), second=guard.save({value:'b'});
  assert.deepEqual(await Promise.all([first,second]),[true,true]);
  assert.equal(maximum,1);
  assert.equal(remote.data.value,'b');
  assert.equal(backup,null);
  remote={revision:9,data:{value:'başka cihaz'}};
  assert.equal(await guard.save({value:'bu cihaz'}),false);
  assert.equal(remote.data.value,'başka cihaz');
  assert.equal(backup.value,'bu cihaz');
  assert.ok(reports.includes('conflict'));
  assert.equal(await guard.save({value:'sonraki giriş'}),false);
  assert.equal(remote.data.value,'başka cihaz');
  assert.equal(backup.value,'sonraki giriş');
  let offlineBackup, offlineReason;
  const offline=createGuard({keep:value=>offlineBackup=value,saved:()=>{offlineBackup=null},report:reason=>offlineReason=reason,write:async()=>{throw Error('bağlantı kesildi')},publish:async()=>{}});
  offline.initialise(1);
  assert.equal(await offline.save({value:'çevrimdışı'}),false);
  assert.equal(offlineBackup.value,'çevrimdışı');
  assert.equal(offlineReason,'error');
  console.log('Sıralı kayıt, cihaz çakışması ve yedek koruması doğrulandı.');
})().catch(error=>{console.error(error);process.exitCode=1});
