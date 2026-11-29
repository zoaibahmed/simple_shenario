import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

// Use the project's compiler so this also runs on the Node version used by CI.
const source=await readFile(new URL('../src/data/homepage.ts',import.meta.url),'utf8')
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const { customerStories, customerComparisons, textureFilm, ingredientAssociationsApproved, storyIsPublishable, comparisonIsPublishable }=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)

const story={id:'qa',format:'photo',approved:true,permissionRecord:'permission-fixture',attribution:'QA fixture, not a customer',productId:'serum',image:'/qa-fixture.jpg'}
const comparison={id:'qa',approved:true,permissionRecord:'permission-fixture',evidenceRecord:'evidence-fixture',claimsApproved:true,productId:'cream',before:'/before-fixture.jpg',after:'/after-fixture.jpg',caption:'QA fixture, not a result'}

test('unverified customer content and candidate film remain unpublished',()=>{
 assert.deepEqual(customerStories,[])
 assert.deepEqual(customerComparisons,[])
 assert.equal(textureFilm.approved,false)
 assert.equal(ingredientAssociationsApproved,false)
})
test('customer stories require approval, attribution, product association and permission',()=>{
 assert.equal(storyIsPublishable(story),true)
 for(const patch of [{approved:false},{attribution:' '},{permissionRecord:''},{productId:'unknown'},{image:''}])assert.equal(storyIsPublishable({...story,...patch}),false)
})
test('video and written experiences require their own media, rather than a stock poster',()=>{
 assert.equal(storyIsPublishable({...story,format:'video'}),false)
 assert.equal(storyIsPublishable({...story,format:'video',video:'/qa-film.mp4'}),true)
 assert.equal(storyIsPublishable({...story,format:'video',video:'/qa-film.mp4',image:''}),false)
 assert.equal(storyIsPublishable({...story,format:'written',words:' '}),false)
 assert.equal(storyIsPublishable({...story,format:'written',words:'QA fixture only'}),true)
})
test('comparison publication requires evidence and exact claims approval',()=>{
 assert.equal(comparisonIsPublishable(comparison),true)
 for(const patch of [{approved:false},{claimsApproved:false},{permissionRecord:' '},{evidenceRecord:''},{before:''},{after:''},{caption:''},{productId:'unknown'}])assert.equal(comparisonIsPublishable({...comparison,...patch}),false)
})
