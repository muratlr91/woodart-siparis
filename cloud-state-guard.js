(function(root){
  'use strict';
  function createGuard(options){
    let revision, ready=false, blocked=false, tail=Promise.resolve(), latest=0;
    return {
      initialise(value){revision=value;ready=true},
      block(){blocked=true},
      save(value){
        if(!ready)return Promise.resolve(false);
        const snapshot=JSON.parse(JSON.stringify(value)), sequence=++latest;
        try{options.keep(snapshot)}catch(error){blocked=true;options.report('storage',error);return Promise.resolve(false)}
        const work=tail.then(async()=>{
          if(!ready||blocked){options.report('blocked');return false}
          try{
            const result=await options.write(snapshot,revision);
            if(!result||result.conflict){blocked=true;options.report('conflict');return false}
            revision=result.revision;
            await options.publish(snapshot);
            if(sequence===latest)options.saved();
            return true;
          }catch(error){blocked=true;options.report('error',error);return false}
        });
        tail=work.catch(()=>false);
        return work;
      }
    };
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={createGuard};
  else root.woodartCloudGuard={createGuard};
})(typeof window==='undefined'?globalThis:window);
