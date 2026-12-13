// Publish only the reviewed static fan site, using Wrangler's own login.
import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,delimiter} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const zone='julesbravo.com',host='dcc.'+zone,worker='dcc-floor-one'
const prefix=resolve('.cache/cloudflare')
const localNode=resolve(prefix,'node_modules/node-win-x64/bin')
const node=existsSync(localNode+'/node.exe')?localNode+'/node.exe':process.execPath
const cli=resolve('node_modules/wrangler/bin/wrangler.js')
const env={...process.env,WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false',
  npm_config_prefix:prefix,PATH:localNode+delimiter+process.env.PATH}
const run=(args,quiet=false)=>{
  const result=spawnSync(node,args,{stdio:quiet?'pipe':'inherit',encoding:'utf8',env,windowsHide:true})
  if(result.error)throw result.error
  if(quiet)return result.status===0?result.stdout:null
  if(result.status!==0)throw Error('Command stopped. Check the message above.')
}
function configCheck(){
  // Reject additions such as a script entrypoint, bindings or other hostnames.
  const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'))
  assert.deepEqual(config,{
    name:worker,compatibility_date:'2025-08-01',workers_dev:false,preview_urls:false,
    cache:{enabled:false},routes:[{pattern:host,custom_domain:true}],
    assets:{directory:'./dist',html_handling:'auto-trailing-slash',not_found_handling:'404-page'}
  })
}
async function preflight(login){
  const signedIn=()=>Boolean(run([cli,'whoami','--json'],true))
  if(!signedIn()){
    if(!login)throw Error('Wrangler needs Cloudflare approval.')
    run([cli,'login','--device','--browser=false','--use-keyring','--scopes',
      'account:read','user:read','zone:read','workers_scripts:write','workers_routes:write'])
    if(!signedIn())throw Error('Cloudflare login is incomplete.')
  }
  // Use only the authenticated CLI session, in memory, for read-only checks.
  let token
  try{token=JSON.parse(run([cli,'auth','token','--json'],true))?.token}catch{}
  if(!token)throw Error('Could not validate the Wrangler session.')
  async function get(path,optional=false){
    const res=await fetch('https://api.cloudflare.com/client/v4'+path,{
      headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(20000)
    })
    if(!res.ok&&optional)return null
    if(!res.ok)throw Error('Cloudflare could not check '+path.split('/').at(-1)+' (HTTP '+res.status+').')
    const data=await res.json()
    if(!data.success||data.result_info?.total_pages>1)throw Error('Incomplete Cloudflare account check.')
    return data.result
  }
  const zones=await get('/zones?name='+zone+'&status=active')
  if(zones.length!==1||zones[0].name!==zone||!zones[0].account.id)throw Error('Expected one active zone for '+zone+'.')
  env.CLOUDFLARE_ACCOUNT_ID=zones[0].account.id
  const api='/accounts/'+env.CLOUDFLARE_ACCOUNT_ID
  const [domains,scripts,subscriptions]=await Promise.all([get(api+'/workers/domains'),
    get(api+'/workers/scripts'),get(api+'/subscriptions',true)])
  console.log('Active zone:',zone,'Plan:',zones[0].plan?.name||'unreported')
  if(subscriptions===null)console.log('Subscription list unavailable with current permissions.')
  else console.log('Active paid Workers subscriptions visible:',subscriptions.filter(s=>
    s.state==='Paid'&&/workers/i.test(s.rate_plan?.id+' '+s.rate_plan?.public_name)).length)
  const related=domains.filter(d=>d.hostname===host||d.service===worker)
  const exists=scripts.some(s=>s.id===worker)
  if(related.some(d=>d.hostname!==host||d.service!==worker)||exists!==Boolean(related.length))
    throw Error('Unexpected Worker or domain assignment. No changes made.')
  if(!exists){
    const dns=await fetch('https://cloudflare-dns.com/dns-query?name='+host+'&type=A',{
      headers:{Accept:'application/dns-json'},signal:AbortSignal.timeout(15000)
    })
    if(!dns.ok||(await dns.json()).Status!==3)throw Error('Could not verify that '+host+' is unused.')
  }
  console.log(exists?'Updating the existing fan site.':'Hostname and Worker name available.')
}
async function verify(){
  const origin='https://'+host
  const digest=b=>createHash('sha256').update(b).digest('hex')
  for(const path of ['/','/play/']){
    const expected=digest(readFileSync('dist'+path+'index.html'))
    for(let attempt=1;;attempt++){
      const response=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(20000)}).catch(()=>null)
      if(response?.ok&&digest(Buffer.from(await response.arrayBuffer()))===expected)break
      if(attempt>=24)throw Error('Could not yet verify '+origin+path+'. Check domain and certificate status.')
      if(attempt===1)console.log('Waiting for DNS, HTTPS and release propagation...')
      await sleep(5000)
    }
  }
  run(['qa/site.mjs',origin])
  console.log('Verified public site:',origin+'/')
}
async function main(){
  const action=process.argv[2]||'check'
  if(!['check','publish','verify','preview','dry-run'].includes(action))throw Error('Unknown action.')
  if(!existsSync(cli))throw Error('Run npm ci in playtest first.')
  configCheck()
  if(action==='verify')return verify()
  if(action==='check')return preflight(false)
  run(['build.mjs'])
  run(['tools/site.mjs'])
  if(action==='preview')return run([cli,'dev','--local','--ip','127.0.0.1','--port','8787'])
  run([cli,'deploy','--dry-run','--outdir','.cache/cf-dryrun'])
  if(action==='dry-run')return
  await preflight(true)
  run([cli,'deploy'])
  await verify()
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
