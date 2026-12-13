// Production deploys run on Cloudflare Pages from a tested commit on main.
// A contributor never needs a Cloudflare credential or a deployment token.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const node=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'})
const origin='https://dcc.julesbravo.com'
const digest=b=>createHash('sha256').update(b).digest('hex')

async function main(action){
  if(!['publish','verify'].includes(action))throw Error('Choose publish or verify.')
  const head=git('rev-parse','HEAD')
  if(git('status','--porcelain'))throw Error('Review and commit your changes before checking a release.')
  if(action==='publish'){
    if(git('branch','--show-current')!=='main')throw Error('Only main can publish.')
    if(git('remote','get-url','--push','origin')!=='https://github.com/julesbravo/dcc.git')
      throw Error('This command is only for the upstream project.')
  }
  node('--test')
  node('build.mjs')
  process.env.CF_PAGES_COMMIT_SHA=head
  node('tools/site.mjs')
  if(action==='publish'){
    console.log('Publishing committed changes through GitHub...')
    execFileSync('git',['push','origin',head+':refs/heads/main'],{stdio:'inherit'})
  }
  for(let attempt=0;attempt<48;attempt++){
    const response=await fetch(origin+'/',{signal:AbortSignal.timeout(12000),redirect:'manual'}).catch(()=>null)
    if(response?.ok&&(await response.text()).includes('https://github.com/julesbravo/dcc/commit/'+head+'"')){
      const game=await fetch(origin+'/play/',{signal:AbortSignal.timeout(30000)})
      if(!game.ok||digest(Buffer.from(await game.arrayBuffer()))!==digest(readFileSync('dist/play/index.html')))
        throw Error('The live game does not match the local release. Check the Pages build.')
      node('qa/site.mjs',origin)
      console.log('Verified '+head.slice(0,7)+' at '+origin)
      return
    }
    if(!attempt)console.log('Waiting for Cloudflare Pages to serve '+head.slice(0,7)+'...')
    await sleep(5000)
  }
  throw Error('Release is not verified yet. Check the Pages deployment log and run npm run verify:site.')
}
main(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1})
