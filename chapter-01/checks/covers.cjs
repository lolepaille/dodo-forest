const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const base=process.argv[2]||pathToFileURL(path.resolve(__dirname,'../../offline/index.html')).href;
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({hasTouch:true,offline:base.startsWith('file:')});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(40000);
    async function cover(selector,story){
      await p.waitForSelector(selector+':enabled');
      for(const [width,height] of [[1120,700],[390,844],[667,375],[568,320]]){
        await p.setViewportSize({width,height});
        const valid=await p.locator('#otherStory').evaluate(a=>{
          const r=a.getBoundingClientRect();
          return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===a&&
            [...a.closest('#cover,#title').querySelectorAll('button,h1')].every(el=>{
              const v=el.getBoundingClientRect();
              return !v.width||v.bottom<=r.top||v.top>=r.bottom||v.right<=r.left||v.left>=r.right;
            });
        });
        if(process.env.CAPTURES)await p.screenshot({path:path.join(process.env.CAPTURES,story+width+'.jpg')});
        assert(valid,story+' at '+width);
      }
      console.log(story,await p.title());
    }
    await p.goto(base,{timeout:90000});
    await cover('#start','Didi');
    await p.tap('#otherStory');
    await cover('#begin','Tiko');
    await p.tap('#begin');
    await p.waitForSelector('#veil:not([hidden])');
    for(const [hash,button] of [['market','port'],['harbour','bay']]){
      await p.goto(new URL('tiko.html#'+hash,base).href);
      await p.reload({timeout:90000});
      await cover('#'+button,hash);
      await p.tap('#'+button);
      await p.waitForSelector('#cover[hidden]',{state:'attached'});
    }
    await p.reload({timeout:90000});
    await p.locator('#otherStory').focus();
    await p.keyboard.press('Enter');
    await p.waitForSelector('#start:enabled');
    await p.tap('#visit');
    await p.waitForSelector('#title',{state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('Both cover links and all three Tiko starts passed. Didi reached the Falls visit.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
